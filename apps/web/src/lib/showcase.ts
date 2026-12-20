/**
 * Posters from the first 100 of IMDb's film and TV charts, shuffled for the six columns.
 * Shared by the landing and auth pages. https://www.imdb.com/chart/top/ and
 * https://www.imdb.com/chart/toptv/
 */
export const SHOWCASE = [
  { path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", title: "The Dark Knight" },
  { path: "/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg", title: "Spirited Away" },
  { path: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", title: "Parasite" },
  { path: "/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg", title: "Interstellar" },
  { path: "/hek3koDUyRQk7FIhPXsa6mT2Zc3.jpg", title: "The Godfather Part II" },
  { path: "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", title: "Fight Club" },
  { path: "/ggFHVNu6YYI5L9pCfOacjizRGt.jpg", title: "Breaking Bad" },
  { path: "/3bhkrj58Vtu7enYsRolD1fZdja1.jpg", title: "The Godfather" },
  { path: "/xlaY2zyzMfkhk0HSC5VUwzoZPU1.jpg", title: "Inception" },
  { path: "/7fn624j5lj3xTme2SgiLCeuedmO.jpg", title: "Whiplash" },
  { path: "/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg", title: "Star Wars" },
  { path: "/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg", title: "Pulp Fiction" },
  { path: "/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg", title: "The Fellowship of the Ring" },
  { path: "/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg", title: "Game of Thrones" },
  { path: "/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg", title: "Forrest Gump" },
  { path: "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg", title: "The Matrix" },
  { path: "/uS9m8OBk1A8eM9I042bx8XXpqAq.jpg", title: "The Silence of the Lambs" },
  { path: "/2hFvxCCWrTmCYwfy7yum0GKRi3Y.jpg", title: "The Pianist" },
  { path: "/nNAeTmF4CtdSgMDplXTDPOpYzsX.jpg", title: "The Empire Strikes Back" },
  { path: "/8VG8fDNiy50H4FedGwdSVUPoaJe.jpg", title: "The Green Mile" },
  { path: "/hTP1DtLGFamjfu8WqjnuQdP1n4i.jpg", title: "Attack on Titan" },
  { path: "/5VTN0pR8gcqV3EPUHHfMGnJYN9L.jpg", title: "The Two Towers" },
  { path: "/uqx37cS8cpHg8U35f9U5IBlrCV3.jpg", title: "Saving Private Ryan" },
  { path: "/bX2xnavhMYjWDoZp1VM6VnU1xwe.jpg", title: "The Good, the Bad and the Ugly" },
  { path: "/ty8TGRuvJLPUmAR1H1nRIsgwvim.jpg", title: "Gladiator" },
  { path: "/sF1U4EUQS8YHUYjNl3pMGNIQyr0.jpg", title: "Schindler's List" },
  { path: "/k9tv1rXZbOhH7eiCk378x61kNQ1.jpg", title: "Grave of the Fireflies" },
  { path: "/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg", title: "Chernobyl" },
  { path: "/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg", title: "The Return of the King" },
  { path: "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg", title: "Dune: Part Two" },
  { path: "/5M0j0B18abtBI5gi2RhfjjurTqb.jpg", title: "Terminator 2: Judgment Day" },
  { path: "/5KCVkau1HEl7ZzfPsKAPM0sMiKc.jpg", title: "The Shawshank Redemption" },
  { path: "/6yoghtyTpznpBik8EngEmJskVUO.jpg", title: "Se7en" },
  { path: "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", title: "Across the Spider-Verse" },
  { path: "/5ZFUEOULaVml7pQuXxhpR2SmVUw.jpg", title: "Fullmetal Alchemist: Brotherhood" },
  { path: "/tCZFfYTIwrR7n94J6G14Y4hAFU6.jpg", title: "Death Note" },
] as const;

export type ShowcaseTitle = (typeof SHOWCASE)[number]["title"];

export const art = (title: ShowcaseTitle) =>
  SHOWCASE.find((piece) => piece.title === title)?.path ?? null;
