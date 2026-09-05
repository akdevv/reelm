/**
 * The artwork the signed-out pages are built from — the wall behind them and the shelf on
 * the landing page. TMDB's image CDN needs no key, so a visitor with no session sees them.
 *
 * Titles ride along so the shelf can name what it is showing rather than presenting a row
 * of unlabelled artwork.
 *
 * Keep the list long. Each column holds its slice twice so the drift can loop seamlessly,
 * which means a short list is a short cycle — the same four posters coming round again is
 * the one thing that gives the loop away.
 *
 * Swap freely: these are the `poster_path` values TMDB gives every title in the archive.
 */
export interface Showpiece {
  path: string;
  title: string;
}

export const SHOWCASE: Showpiece[] = [
  { path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", title: "The Dark Knight" },
  { path: "/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg", title: "Spirited Away" },
  { path: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", title: "Parasite" },
  { path: "/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg", title: "Interstellar" },
  { path: "/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg", title: "The Return of the King" },
  { path: "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", title: "Fight Club" },
  { path: "/abf8tHznhSvl9BAElD2cQeRr7do.jpg", title: "Arcane" },
  { path: "/q719jXXEzOoYaps6babgKnONONX.jpg", title: "Your Name." },
  { path: "/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg", title: "Game of Thrones" },
  { path: "/7fn624j5lj3xTme2SgiLCeuedmO.jpg", title: "Whiplash" },
  { path: "/iiZZdoQBEYBv6id8su7ImL0oCbD.jpg", title: "Into the Spider-Verse" },
  { path: "/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg", title: "Dark" },
  { path: "/dmo6TYuuJgaYinXBPjrgG9mB5od.jpg", title: "The Last of Us" },
  { path: "/cMYCDADoLKLbB83g4WnJegaZimC.jpg", title: "Princess Mononoke" },
  { path: "/xlaY2zyzMfkhk0HSC5VUwzoZPU1.jpg", title: "Inception" },
  { path: "/hTP1DtLGFamjfu8WqjnuQdP1n4i.jpg", title: "Attack on Titan" },
  { path: "/2hFvxCCWrTmCYwfy7yum0GKRi3Y.jpg", title: "The Pianist" },
  { path: "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", title: "Across the Spider-Verse" },
  { path: "/nNAeTmF4CtdSgMDplXTDPOpYzsX.jpg", title: "The Empire Strikes Back" },
  { path: "/13kOl2v0nD2OLbVSHnHk8GUFEhO.jpg", title: "Howl's Moving Castle" },
  { path: "/tCZFfYTIwrR7n94J6G14Y4hAFU6.jpg", title: "Death Note" },
  { path: "/in1R2dDc421JxsoRWaIIAqVI2KE.jpg", title: "The Boys" },
  { path: "/k9tv1rXZbOhH7eiCk378x61kNQ1.jpg", title: "Grave of the Fireflies" },
  { path: "/5ZFUEOULaVml7pQuXxhpR2SmVUw.jpg", title: "Fullmetal Alchemist: Brotherhood" },
  { path: "/yaGt4GIutpbXHsv48tWceWg6s56.jpg", title: "Avatar: The Last Airbender" },
  { path: "/2HKBc5UiFw8JrruHq8S1Y7TnlW0.jpg", title: "X-Men '97" },
  { path: "/owhkU6KRqdXoUQpjV8uyZGPtX58.jpg", title: "Rick and Morty" },
  { path: "/xUfRZu2mi8jH6SzQEJGP6tjBuYj.jpg", title: "Demon Slayer" },
  { path: "/4tblBrslcKSifMVZ3TmtT2ukMor.jpg", title: "Invincible" },
  { path: "/yihdXomYb5kTeSivtFndMy5iDmf.jpg", title: "Project Hail Mary" },
  { path: "/8VG8fDNiy50H4FedGwdSVUPoaJe.jpg", title: "The Green Mile" },
  { path: "/Cw4hIUIAmSYfK9QfaUW5igp9La.jpg", title: "Forrest Gump" },
  { path: "/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg", title: "The Fellowship of the Ring" },
  { path: "/5VTN0pR8gcqV3EPUHHfMGnJYN9L.jpg", title: "The Two Towers" },
  { path: "/qhcwrnnCnN8NE1N6XXKHFmveJR9.jpg", title: "The Umbrella Academy" },
  { path: "/dT10AxJIXVvRwFAew4tt2RhzJrD.jpg", title: "One-Punch Man" },
];
