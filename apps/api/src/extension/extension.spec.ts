import { inflateRawSync } from "node:zlib";
import { crc32, extensionFiles, pageScript, zip } from "./extension";

describe("browser extension", () => {
  const files = extensionFiles("https://pantarr.example.com");
  const manifest = JSON.parse(files["manifest.json"].toString());

  it("runs the script of every store in its pages, started by the bridge", () => {
    expect(manifest.manifest_version).toBe(3);
    const ids = manifest.content_scripts.slice(1).map((c: { js: string[] }) => c.js[0]);
    expect(ids).toEqual(expect.arrayContaining(["stores/intermarche-cart.js", "stores/leclerc-cart.js", "stores/lidl-plus.js"]));
    expect(manifest.content_scripts[0]).toMatchObject({ js: ["bridge.js"], run_at: "document_start" });
    expect(manifest.content_scripts[1]).toMatchObject({ world: "MAIN" });
    expect(manifest.host_permissions).toContain("https://pantarr.example.com/*");
    expect(manifest.host_permissions).toContain("https://www.intermarche.com/*");
    for (const [name, data] of Object.entries(files).filter(([n]) => n.startsWith("stores/"))) {
      const js = data.toString();
      expect({ name, leftover: /@@PANTARR|PANTARRHOUSEHOLD|__PANTARR_|==UserScript==/.test(js) }).toEqual({ name, leftover: false });
      expect(js).toContain("__cfg");
      expect(() => new Function(js)).not.toThrow();   // valid JavaScript
    }
    expect(files["popup.js"].toString()).toContain('const DEFAULT_API = "https://pantarr.example.com"');
  });

  it("refuses a script using the configuration in an unknown way", () => {
    expect(() => pageScript('fetch("@@PANTARR_API@@");')).toThrow();   // without the relay
    expect(() => pageScript('const x = "@@PANTARR_API@@" + "/y"; const k = "@@PANTARR_KEY@@";')).toThrow();
  });

  it("writes a valid zip archive", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
    const z = zip({ "a.txt": Buffer.from("bonjour bonjour bonjour"), "dir/b.json": Buffer.from("{}") });
    expect(z.readUInt32LE(0)).toBe(0x04034b50);
    const nameLength = z.readUInt16LE(26), size = z.readUInt32LE(18);
    expect(z.subarray(30, 30 + nameLength).toString()).toBe("a.txt");
    expect(inflateRawSync(z.subarray(30 + nameLength, 30 + nameLength + size)).toString()).toBe("bonjour bonjour bonjour");
    expect(z.readUInt32LE(z.length - 22)).toBe(0x06054b50);
    expect(z.readUInt16LE(z.length - 12)).toBe(2);
  });
});

describe("the key stays out of the page", () => {
  const settle = () => new Promise((f) => setTimeout(f, 20));
  /** A page with both worlds on the same document ; every event the document carries is noted. */
  function page() {
    const seen: string[] = [], requests: { url: string; auth: string; body: unknown }[] = [];
    const doc = Object.assign(new EventTarget(), { started: false, readyState: "complete", querySelector: () => (doc.started ? {} : null) });
    const emit = doc.dispatchEvent.bind(doc);
    doc.dispatchEvent = (e: Event) => { seen.push(`${e.type} ${(e as CustomEvent).detail ?? ""}`); return emit(e); };
    const window: Record<string, unknown> = {};
    const bridge = () => new Function("document", "chrome", "MutationObserver", "fetch", extensionFiles()["bridge.js"].toString())(doc,
      { storage: { local: { get: async () => ({ api: "https://p.example/api/v1", key: "ptr_secret", household: "h1" }) } } },
      class { observe() { /* the page never starts by itself here */ } disconnect() { /* same */ } },
      async (url: string, o: { headers: Record<string, string>; body: unknown }) => { requests.push({ url, auth: o.headers.Authorization, body: o.body }); return new Response('{"ok":1}', { status: 201 }); });
    const script = () => new Function("document", "window", pageScript('window.household = "PANTARRHOUSEHOLD"; window.relay = __relay;'))(doc, window);
    return { doc, seen, requests, window, bridge, script };
  }
  type Relay = (path: string, o?: object) => Promise<Response>;

  it.each([["bridge first", true], ["script first", false]])("relays the requests of the script (%s)", async (_, bridgeFirst) => {
    const p = page();
    if (bridgeFirst) { p.bridge(); p.script(); } else { p.script(); p.bridge(); }
    p.doc.started = true;
    await settle();
    expect(p.window.household).toBe("h1");
    const relay = p.window.relay as Relay;
    const r = await relay("/bridge/x-cart/order?household=h1", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    expect([r.status, await r.json()]).toEqual([201, { ok: 1 }]);
    await relay("/bridge/x/tickets?household=h1", { method: "POST", body: new Blob([new Uint8Array([0, 200, 255])]) });
    expect(p.requests[0]).toEqual({ url: "https://p.example/api/v1/bridge/x-cart/order?household=h1", auth: "Bearer ptr_secret", body: "{}" });
    expect(p.requests[1].body).toEqual(new Uint8Array([0, 200, 255]));
    expect(p.seen.join("\n")).not.toContain("ptr_secret");
    for (const path of ["/users?x", "/bridge/recipes/import?household=h1", "/bridge/x/../../users?a", "/bridge/x/cart/../../../users?a"])
      await expect(relay(path)).rejects.toThrow("refused");
    expect(p.requests).toHaveLength(2);
  });
  it("answers nothing to a page that introduces itself", async () => {
    const p = page();
    p.bridge();
    p.doc.started = true;
    const name = `pantarr-${"a".repeat(32)}`;
    p.doc.dispatchEvent(new CustomEvent("pantarr-hello", { detail: name }));
    p.doc.dispatchEvent(new CustomEvent("pantarr-config-request"));
    p.doc.dispatchEvent(new CustomEvent(`${name}-out`, { detail: JSON.stringify({ id: 1, path: "/bridge/x/cart?household=h1" }) }));
    await settle();
    expect(p.requests).toEqual([]);
    expect(p.seen.some((x) => /-(ok|in) /.test(x))).toBe(false);
  });
});

describe("archives of the browser stores", () => {
  const store = (target: "chrome" | "firefox") => {
    const files = extensionFiles("", target);
    return { files, manifest: JSON.parse(files["manifest.json"].toString()) };
  };
  it("talks to no instance by default and asks no access beyond the stores and recipe sites", () => {
    const { files, manifest } = store("chrome");
    expect(files["popup.js"].toString()).toContain('const DEFAULT_API = ""');
    expect(manifest.optional_host_permissions).toBeUndefined();
    expect(manifest.host_permissions.every((h: string) => h.startsWith("https://"))).toBe(true);
    expect(manifest.host_permissions).not.toContain("https://*/*");
    expect(manifest.permissions).toEqual(["storage"]);
  });
  it("gives each browser its own manifest, with icons of the right sizes", () => {
    const chrome = store("chrome").manifest, { files, manifest: firefox } = store("firefox");
    expect(chrome.browser_specific_settings).toBeUndefined();
    expect(firefox.browser_specific_settings.gecko).toMatchObject({ id: "extension@pantarr.app", data_collection_permissions: { required: ["websiteContent", "financialAndPaymentInfo"] } });
    for (const [size, file] of Object.entries(firefox.icons as Record<string, string>)) {
      expect(files[file].readUInt32BE(16)).toBe(Number(size));   // PNG width
    }
  });
});
