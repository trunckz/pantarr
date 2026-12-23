// Pantarr extension — runs on the store sites (isolated world): makes the requests to Pantarr for the store scripts,
// which run in the page to use the site's own search and basket. The key stays here: the page never gets it.
// Each store script gives, before the first script of the page can run, a random name ; the two then talk through events
// of that name, which the page does not know. Only the routes of the store scripts are served.
(() => {
  const ROUTES = /^\/bridge\/(?!recipes\/|list\/)[a-z0-9-]+\/(cart|products|choice|order|unknown|receipts|tickets|tickets\/unknown|tickets\/empty)\?[^#]*$/;
  const storage = chrome.storage.local.get(["api", "key", "household"]);

  // open only while the page has neither script nor body: nothing of the page has run yet
  let open = true;
  const pageStarted = () => !!document.querySelector("script, body");
  const watch = new MutationObserver(() => { if (pageStarted()) { open = false; watch.disconnect(); } });
  watch.observe(document, { childList: true, subtree: true });

  const serve = (name) => {
    const say = (m) => document.dispatchEvent(new CustomEvent(name + "-in", { detail: JSON.stringify(m) }));
    document.addEventListener(name + "-out", async (e) => {
      let q = null;
      try { q = JSON.parse(e.detail); } catch { return; }
      try {
        const c = await storage;
        if (!c.api || !c.key || !ROUTES.test(q.path)) throw new Error("refused");
        const body = q.base64 ? Uint8Array.from(atob(q.body), (x) => x.charCodeAt(0)) : q.body;
        const r = await fetch(c.api + q.path, { method: q.method === "POST" ? "POST" : "GET", credentials: "omit", body: body ?? undefined,
          headers: { Authorization: `Bearer ${c.key}`, ...(q.type ? { "Content-Type": q.type } : {}) } });
        say({ id: q.id, status: r.status, type: r.headers.get("content-type") || "", text: await r.text() });
      } catch (x) { say({ id: q.id, error: String((x && x.message) || x) }); }
    });
    storage.then((c) => { if (c.api && c.key) say({ household: c.household || "" }); });   // connected: the script may start
  };
  document.addEventListener("pantarr-hello", (e) => {
    if (!open || pageStarted() || !/^pantarr-[0-9a-f]{32}$/.test(e.detail)) return;
    serve(e.detail);
    document.dispatchEvent(new CustomEvent(e.detail + "-ok"));
  });
  document.dispatchEvent(new CustomEvent("pantarr-ready"));   // for the store scripts started before this one
})();
