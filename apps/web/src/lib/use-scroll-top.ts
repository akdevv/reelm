import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

/**
 * Start a new page at the top of it.
 *
 * A single-page app keeps the window's scroll across a route change, so opening a title
 * from halfway down the home page dropped you halfway down the title page. React Router
 * ships `<ScrollRestoration />` for this, but it only works inside a data router, and
 * this app mounts a plain `<BrowserRouter>`.
 *
 * Back and forward are left alone. The browser restores those itself, and that is the
 * behaviour you want: returning to the archive should put you back on the row you left,
 * not at the top of a grid you have to find your place in again.
 *
 * Keyed on the path only. The archive keeps its filters in the query string, and a filter
 * change is the one navigation where holding your position is right.
 */
export function useScrollTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === "POP") return;
    window.scrollTo(0, 0);
  }, [pathname, navigationType]);
}
