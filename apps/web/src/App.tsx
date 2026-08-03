import { Navigate, Route, Routes, useParams } from "react-router";

import Home from "@/pages/home";
import Archive from "@/pages/archive";
import FilmPage from "@/pages/film";
import ShowPage from "@/pages/show";
import Stats from "@/pages/stats";
import NotFound from "@/pages/not-found";
import Navbar from "@/components/navbar";
import { titlePath } from "@/components/archive/item-path";

export default function App() {
  return (
    <div className="mx-auto max-w-350 px-4 pt-6 pb-20 sm:px-7">
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/archive" element={<Archive />} />
          {/* A title is a record in the archive, so it lives under it. */}
          <Route path="/archive/film/:id" element={<FilmPage />} />
          <Route path="/archive/show/:id" element={<ShowPage />} />
          <Route path="/stats" element={<Stats />} />

          {/* The addresses titles used to live at. Anything already bookmarked or shared
              still lands, rather than falling through to the 404. */}
          <Route path="/film/:id" element={<MovedTitle kind="film" />} />
          <Route path="/show/:id" element={<MovedTitle kind="show" />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}

/** `replace`, so Back skips the address that no longer exists. */
function MovedTitle({ kind }: { kind: "film" | "show" }) {
  const { id } = useParams();
  return <Navigate to={titlePath(kind, Number(id))} replace />;
}
