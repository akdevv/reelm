import { Navigate, Route, Routes, useParams } from "react-router";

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
import { Loader } from "@/components/common";
import { Navbar } from "@/components/layout";
import { titlePath } from "@/lib/paths";
import { useScrollTop } from "@/lib/use-scroll-top";
import { useSession } from "@/lib/use-session";

export default function App() {
  const { user, loading } = useSession();
  useScrollTop();

  return (
    // On a phone, signed in, the tab bar covers the bottom 60px plus the home indicator.
    <div
      className={`mx-auto max-w-350 px-4 pt-6 sm:px-7 sm:pb-20 ${
        user ? "pb-[calc(6rem+env(safe-area-inset-bottom))]" : "pb-20"
      }`}
    >
      <Navbar />

      <main>
        {/* Until /auth/me lands, "signed out" isn't a fact yet — routing on it would
            flash the login page at someone who is already signed in. */}
        {loading ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader size={26} text="Loading" />
          </div>
        ) : user ? (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/archive" element={<Archive />} />
            {/* A title is a record in the archive, so it lives under it. */}
            <Route path="/archive/film/:id" element={<FilmPage />} />
            <Route path="/archive/show/:id" element={<ShowPage />} />
            {/* The same page for a title you have not archived, keyed by TMDB's id. */}
            <Route path="/discover/film/:id" element={<FilmPage preview />} />
            <Route path="/discover/show/:id" element={<ShowPage preview />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/watching" element={<Watching />} />
            <Route path="/reset" element={<Reset />} />
            {/* A list is not a fold of the archive: it can hold titles nobody has
                archived, and more than one person can write to it. */}
            <Route path="/lists" element={<Lists />} />
            <Route path="/lists/:id" element={<ListPage />} />
            <Route path="/u/:handle" element={<Profile />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/settings" element={<Settings />} />

            {/* Nothing to sign into any more. */}
            <Route path="/login" element={<Navigate to="/" replace />} />

            {/* The addresses titles used to live at. Anything already bookmarked or shared
                still lands, rather than falling through to the 404. */}
            <Route path="/film/:id" element={<MovedTitle kind="film" />} />
            <Route path="/show/:id" element={<MovedTitle kind="show" />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset" element={<Reset />} />
            {/* `replace` keeps Back from bouncing off the guard into the page it refused. */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

/** `replace`, so Back skips the address that no longer exists. */
function MovedTitle({ kind }: { kind: "film" | "show" }) {
  const { id } = useParams();
  return <Navigate to={titlePath(kind, Number(id))} replace />;
}
