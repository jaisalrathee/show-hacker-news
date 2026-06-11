import { useCallback, useEffect, useState } from "react";

export type Route = { name: "home" } | { name: "detail"; id: number };

function parse(pathname: string): Route {
  const m = pathname.match(/^\/item\/(\d+)/);
  if (m) return { name: "detail", id: Number(m[1]) };
  return { name: "home" };
}

/** Minimal History-API router: `/` or `/show` → home, `/item/:id` → detail. */
export function useRouter() {
  const [route, setRoute] = useState<Route>(() => parse(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(parse(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((to: Route, opts: { replace?: boolean } = {}) => {
    const path = to.name === "detail" ? `/item/${to.id}` : "/show";
    if (opts.replace) window.history.replaceState({}, "", path);
    else window.history.pushState({}, "", path);
    setRoute(to);
    window.scrollTo({ top: 0 });
  }, []);

  const back = useCallback(() => {
    // Prefer real history so scroll position is restored by the browser.
    if (window.history.length > 1) window.history.back();
    else navigate({ name: "home" }, { replace: true });
  }, [navigate]);

  return { route, navigate, back };
}
