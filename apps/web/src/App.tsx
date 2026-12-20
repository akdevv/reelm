import { Navigate, Route, Routes, useLocation, useParams } from "react-router";

import Home from "@/pages/home";
import Archive from "@/pages/archive";
import FilmPage from "@/pages/film";
import ShowPage from "@/pages/show";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Reset from "@/pages/reset";
import Friends from "@/pages/friends";
import Settings from "@/pages/settings";
import Lists from "@/pages/lists";
import ListPage from "@/pages/list";
import Profile from "@/pages/profile";
import Stats from "@/pages/stats";
import Watching from "@/pages/watching";
import NotFound from "@/pages/not-found";
import { Privacy, Terms } from "@/pages/legal";
import Loader from "@/components/common/loader";
import Navbar from "@/components/layout/navbar";
import ImportProvider from "@/lib/import-provider";
import { titlePath } from "@/lib/paths";
import { useScrollTop } from "@/lib/use-scroll-top";
import { useSession } from "@/lib/use-session";

export default function App() {
  const { user, loading } = useSession();
  const { pathname, search } = useLocation();
  useScrollTop();
  // Auth pages bring their own way home, so no navbar.
  const bare = pathname === "/login" || pathname === "/reset";

  return (
    // Room for the phone tab bar and the home indicator.
    <div
      className={
        bare
          ? ""
          : `mx-auto max-w-350 px-4 pt-6 sm:px-7 ${
              user ? "pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-20" : "pb-20"
            }`
      }
    >
      {!bare && <Navbar />}

      <main>
        {/* Wait for the session, or signed-in users see a flash of the login page. */}
        {loading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader size={26} text="Loading" />
          </div>
        ) : user ? (
          // Outside the routes, so an import keeps running across pages.
          <ImportProvider>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/archive" element={<Archive />} />
              <Route path="/archive/film/:id" element={<FilmPage />} />
              <Route path="/archive/show/:id" element={<ShowPage />} />
              <Route path="/discover/film/:id" element={<FilmPage preview />} />
              <Route path="/discover/show/:id" element={<ShowPage preview />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/watching" element={<Watching />} />
              <Route path="/reset" element={<Reset />} />
              <Route path="/lists" element={<Lists />} />
              <Route path="/lists/:id" element={<ListPage />} />
              <Route path="/u/:handle" element={<Profile />} />
              <Route path="/friends" element={<Friends />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />

              <Route path="/login" element={<Navigate to="/" replace />} />

              {/* Old title URLs, so existing bookmarks still work. */}
              <Route path="/film/:id" element={<MovedTitle kind="film" />} />
              <Route path="/show/:id" element={<MovedTitle kind="show" />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </ImportProvider>
        ) : (
          <Routes>
            {/* A failed confirm link lands on / with ?error=; the login page explains it. */}
            <Route
              path="/"
              element={
                new URLSearchParams(search).has("error") ? (
                  <Navigate to={`/login${search}`} replace />
                ) : (
                  <Landing />
                )
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/reset" element={<Reset />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            {/* `replace`, so Back doesn't bounce off the guard. */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

function MovedTitle({ kind }: { kind: "film" | "show" }) {
  const { id } = useParams();
  return <Navigate to={titlePath(kind, Number(id))} replace />;
}
