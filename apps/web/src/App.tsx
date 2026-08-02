import { Route, Routes } from "react-router";

import Home from "@/pages/home";
import Archive from "@/pages/archive";
import FilmPage from "@/pages/film";
import ShowPage from "@/pages/show";
import Stats from "@/pages/stats";
import NotFound from "@/pages/not-found";
import Navbar from "@/components/navbar";

export default function App() {
  return (
    <div className="mx-auto max-w-350 px-4 pt-6 pb-20 sm:px-7">
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/film/:id" element={<FilmPage />} />
          <Route path="/show/:id" element={<ShowPage />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}
