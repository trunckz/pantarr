// Hosted mode: the connectors of a household call addresses typed by that household (calendar, CalDAV, Home Assistant,
// Grocy, OpenAI-compatible…). They must not reach the private network of the platform (SSRF): every address, and every
// redirect, is resolved and refused when it points to a loopback, private, link-local or shared address. The shared
// Mealie of the platform is the only internal address allowed.
import { lookup as systemLookup } from "node:dns";
import { lookup } from "node:dns/promises";
import { isIP, type LookupFunction } from "node:net";
import { Agent } from "undici";
import { config } from "../config";
import { AppError } from "../i18n/i18n";

const V4_BLOCKED: [string, number][] = [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4]];
const v4 = (ip: string) => ip.split(".").reduce((n, x) => n * 256 + Number(x), 0);

export function isPrivate(ip: string): boolean {
  if (isIP(ip) === 4) return V4_BLOCKED.some(([net, bits]) => Math.floor(v4(ip) / 2 ** (32 - bits)) === Math.floor(v4(net) / 2 ** (32 - bits)));
  const x = ip.toLowerCase();
  // IPv4 carried by IPv6 (mapped, translated, compatible), also written in hexadecimal: « ::ffff:7f00:1 » is 127.0.0.1
  // (the form URL gives to an address typed « ::ffff:127.0.0.1 »)
  const hex = x.match(/^::(?:ffff:(?:0:)?)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) return isPrivate([hex[1], hex[2]].flatMap((h) => [parseInt(h, 16) >> 8, parseInt(h, 16) & 255]).join("."));
  if (x.startsWith("::ffff:")) return isIP(x.slice(7)) !== 4 || isPrivate(x.slice(7));
  if (/^::(\d+\.){3}\d+$/.test(x)) return isPrivate(x.slice(2));   // IPv4-compatible form
  // NAT64 (64:ff9b::/96, 64:ff9b:1::/48) and 6to4 (2002::/16) carry an IPv4 address that may be internal ; discard
  // prefix 100::/64 and documentation 2001:db8::/32 are never a real service
  if (/^64:ff9b:/.test(x) || x.startsWith("2002:") || /^100::/.test(x) || /^100:0:0:0:/.test(x) || /^2001:0?db8:/.test(x)) return true;
  return x === "::" || x === "::1" || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || x.startsWith("ff");
}

/** An http(s) address whose name resolves only to public addresses. */
async function isPublic(url: URL): Promise<boolean> {
  if (!["http:", "https:"].includes(url.protocol)) return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const ips = isIP(host) ? [host] : await lookup(host, { all: true }).then((a) => a.map((x) => x.address)).catch(() => []);
  return ips.length > 0 && !ips.some(isPrivate);
}

/** Name resolution of the connection itself: the addresses are checked again at the moment they are used. Without it a
 * name could give a public address to the check above, then an internal one to the connection (DNS rebinding). */
export const publicLookup: LookupFunction = (host, options, done) => {
  systemLookup(host, { ...options, all: true }, (error, found) => {
    if (error) return done(error, "", 0);
    const bad = !found.length || found.some((a) => isPrivate(a.address));
    if (bad) return done(Object.assign(new Error(`${host}: private address refused`), { code: "EPRIVATE" }), "", 0);
    if (options.all) (done as unknown as (e: null, a: typeof found) => void)(null, found);
    else done(null, found[0].address, found[0].family);
  });
};
const publicOnly = new Agent({ connect: { lookup: publicLookup } });

const isMealie = (url: URL) => !!config.hosted.mealieUrl && url.origin === new URL(config.hosted.mealieUrl).origin;

/** For an address another service will fetch for us (a recipe imported by Mealie): public addresses only, the shared
 * Mealie itself included. Mealie follows redirects on its own: its outgoing traffic must still be filtered (firewall). */
export async function assertPublicAddress(address: string): Promise<void> {
  let url: URL;
  try { url = new URL(address); } catch { throw new AppError(400, "hosted.privateAddress"); }
  if (!(await isPublic(url))) throw new AppError(400, "hosted.privateAddress");
}

// Headers that follow a redirect to another origin. Everything else is dropped: Authorization and Cookie, as the native
// fetch does, and also the keys that connectors send in their own headers (GROCY-API-KEY, X-Api-Key…).
const CROSS_ORIGIN_HEADERS = new Set(["accept", "accept-language", "content-type", "depth", "user-agent"]);

function withoutCredentials(headers: RequestInit["headers"]): Headers {
  return new Headers([...new Headers(headers)].filter(([name]) => CROSS_ORIGIN_HEADERS.has(name)));
}

/** fetch() that refuses private addresses, redirects followed by hand (each one checked, credentials kept to their origin). */
export async function safeFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  let url = new URL(typeof input === "string" || input instanceof URL ? input.toString() : input.url);
  for (let hop = 0; hop < 5; hop++) {
    const internal = isMealie(url);
    if (!internal && !(await isPublic(url))) throw new AppError(400, "hosted.privateAddress");
    const r = await fetch(url, { ...init, redirect: "manual", ...(internal ? {} : { dispatcher: publicOnly }) } as RequestInit).catch((e: Error & { cause?: { code?: string } }) => {
      throw e.cause?.code === "EPRIVATE" ? new AppError(400, "hosted.privateAddress") : e;
    });
    const next = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
    if (!next) return r;
    const target = new URL(next, url);
    if (target.origin !== url.origin) init = { ...init, headers: withoutCredentials(init.headers) };
    url = target;
    if (r.status === 303) init = { ...init, method: "GET", body: undefined };
  }
  throw new AppError(400, "hosted.privateAddress");
}

/** Connectors not offered on the hosted version: documents (too sensitive to host for others), the Keep companion. */
export const HOSTED_BLOCKED = ["paperless", "google-keep"];
