import fs from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

/**
 * Exercises public/sw.js in a mocked service-worker environment: offline page precache,
 * network-only navigations (no task HTML cached), offline fallback per locale and static cache-first.
 */
type Listener = (event: { request?: Request; respondWith?: (response: Promise<Response> | Response) => void; waitUntil?: (promise: Promise<unknown>) => void }) => void;

function createSwEnv(fetchImpl: (input: Request | string, init?: RequestInit) => Promise<Response>) {
  const store = new Map<string, Map<string, Response>>();
  const listeners: Record<string, Listener[]> = {};
  const self = {
    location: { origin: "http://localhost:3000" },
    addEventListener(type: string, listener: Listener) {
      (listeners[type] ??= []).push(listener);
    },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  };
  const caches = {
    async open(name: string) {
      if (!store.has(name)) store.set(name, new Map());
      const cacheMap = store.get(name)!;
      return {
        async put(request: Request | string, response: Response) {
          const key = typeof request === "string" ? new URL(request, "http://localhost:3000").href : request.url;
          cacheMap.set(key, response.clone());
        },
        async match(request: Request | string) {
          const key = typeof request === "string" ? new URL(request, "http://localhost:3000").href : request.url;
          const hit = cacheMap.get(key);
          return hit ? hit.clone() : undefined;
        },
        async addAll(urls: string[]) {
          for (const url of urls) {
            const response = await fetchImpl(url);
            cacheMap.set(new URL(url, "http://localhost:3000").href, response);
          }
        },
      };
    },
    async keys() {
      return [...store.keys()];
    },
    async delete(name: string) {
      return store.delete(name);
    },
  };
  const context = vm.createContext({ self, caches, fetch: fetchImpl, URL, Response, Request, Promise, Set, console });
  vm.runInContext(fs.readFileSync("public/sw.js", "utf8"), context);
  const fire = async (type: string, event: Record<string, unknown>) => {
    const waits: Promise<unknown>[] = [];
    for (const listener of listeners[type] ?? []) listener({ ...event, waitUntil: (p: Promise<unknown>) => waits.push(p) } as never);
    await Promise.all(waits);
  };
  return { fire, store };
}

function htmlResponse(body: string) {
  return new Response(body, { status: 200, headers: { "content-type": "text/html" } });
}

function navigateRequest(url: string): Request {
  const request = new Request(url, { method: "GET" });
  Object.defineProperty(request, "mode", { value: "navigate", configurable: true });
  return request;
}

describe("service worker (public/sw.js)", () => {
  it("precaches offline pages and their static assets without caching app HTML on navigation", async () => {
    const fetched: string[] = [];
    const env = createSwEnv(async (input) => {
      const url = typeof input === "string" ? input : input.url;
      fetched.push(url);
      if (url.endsWith("/offline")) {
        return htmlResponse('<html><link href="/_next/static/app.css" rel="stylesheet"><script src="/_next/static/app.js"></script></html>');
      }
      if (url.includes("/_next/static/")) return new Response("asset", { status: 200 });
      return htmlResponse("<html>app page with private task data</html>");
    });

    await env.fire("install", {});
    const cache = env.store.get("taskflow-shell-v2")!;
    expect([...cache.keys()]).toEqual(
      expect.arrayContaining([
        "http://localhost:3000/en/offline",
        "http://localhost:3000/id/offline",
        "http://localhost:3000/_next/static/app.css",
        "http://localhost:3000/_next/static/app.js",
      ]),
    );

    // Online navigation: returns the network response and does NOT store it.
    let responded: Promise<Response> | Response | undefined;
    await env.fire("fetch", {
      request: navigateRequest("http://localhost:3000/en/board"),
      respondWith: (r: Promise<Response> | Response) => (responded = r),
    });
    const onlineResponse = await Promise.resolve(responded!);
    expect(await onlineResponse.text()).toContain("private task data");
    expect([...cache.keys()].some((key) => key.includes("/en/board"))).toBe(false);
    expect(fetched.some((url) => url.includes("/en/board"))).toBe(true);
  });

  it("falls back to the localized offline page when navigation fails", async () => {
    let offline = false;
    const env = createSwEnv(async (input) => {
      const url = typeof input === "string" ? input : input.url;
      if (url.endsWith("/offline")) return htmlResponse(`offline page ${url}`);
      if (offline) throw new Error("network down");
      return htmlResponse("online");
    });
    await env.fire("install", {});
    offline = true;

    for (const [path, expected] of [
      ["/en/board", "offline page /en/offline"],
      ["/id/board", "offline page /id/offline"],
      ["/id", "offline page /id/offline"],
      ["/en/tasks/123", "offline page /en/offline"],
    ] as const) {
      let responded: Promise<Response> | Response | undefined;
      await env.fire("fetch", {
        request: navigateRequest(`http://localhost:3000${path}`),
        respondWith: (r: Promise<Response> | Response) => (responded = r),
      });
      const response = await Promise.resolve(responded!);
      expect(await response.text(), path).toBe(expected);
    }
  });

  it("serves static assets cache-first, caches them on first use, and ignores non-GET / cross-origin", async () => {
    let assetFetches = 0;
    const env = createSwEnv(async (input) => {
      const url = typeof input === "string" ? input : input.url;
      if (url.includes("/_next/static/")) {
        assetFetches += 1;
        return new Response(`asset ${assetFetches}`, { status: 200 });
      }
      if (url.endsWith("/offline")) return htmlResponse("offline");
      return htmlResponse("other");
    });
    await env.fire("install", {});

    const getAsset = async () => {
      let responded: Promise<Response> | Response | undefined;
      await env.fire("fetch", {
        request: new Request("http://localhost:3000/_next/static/chunk-abc.js", { method: "GET" }),
        respondWith: (r: Promise<Response> | Response) => (responded = r),
      });
      return Promise.resolve(responded!);
    };
    const first = await getAsset();
    const second = await getAsset();
    expect(await first.text()).toBe("asset 1");
    expect(await second.text()).toBe("asset 1");
    expect(assetFetches).toBe(1);

    // Mutations and cross-origin requests are not intercepted at all.
    let called = false;
    const respondWith = () => {
      called = true;
    };
    await env.fire("fetch", {
      request: new Request("http://localhost:3000/_next/static/chunk-abc.js", { method: "POST" }),
      respondWith,
    });
    await env.fire("fetch", {
      request: new Request("https://fxjsudsxrbzlcuknddre.supabase.co/rest/v1/tasks", { method: "GET" }),
      respondWith,
    });
    expect(called).toBe(false);
  });

  it("drops older cache versions on activate", async () => {
    const env = createSwEnv(async () => htmlResponse("ok"));
    env.store.set("taskflow-shell-v1", new Map());
    await env.fire("activate", {});
    expect([...env.store.keys()]).not.toContain("taskflow-shell-v1");
  });
});
