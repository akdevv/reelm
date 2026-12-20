import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

/**
 * Scroll to the top on a new page. `<ScrollRestoration />` needs a data router, which we
 * don't use. Back/forward are left to the browser, and query-only changes (archive
 * filters) keep their position.
 */
export function useScrollTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === "POP") return;
    window.scrollTo(0, 0);
  }, [pathname, navigationType]);
}
