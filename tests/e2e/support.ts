import { expect, test as base, type Browser, type Page } from "playwright/test";

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    await prepare(page);
    await use(page);
  },
});

/**
 * Each page gets its own IP, so per-IP rate limits count each test separately.
 * Poster fetches are blocked; they'd only time out offline.
 */
export async function prepare(page: Page) {
  await page.setExtraHTTPHeaders({ "cf-connecting-ip": `198.51.${rand(255)}.${rand(254) + 1}` });
  await page.route("https://image.tmdb.org/**", (route) => route.abort());
  return page;
}

/** A second user: a separate browser context with its own cookies. */
export async function stranger(browser: Browser) {
  const context = await browser.newContext();
  return prepare(await context.newPage());
}

export { expect };

const rand = (n: number) => Math.floor(Math.random() * n);

export const newEmail = (tag = "user") =>
  `${tag}-${Date.now().toString(36)}-${rand(1e6).toString(36)}@reelm.test`;

export const PASSWORD = "a long password";

interface Mail {
  to: string;
  subject: string;
  text: string;
}

/** Mail the fake Resend got for this address, oldest first. */
export async function inbox(email: string): Promise<Mail[]> {
  const res = await fetch(`http://localhost:8790/__mails?to=${encodeURIComponent(email)}`);
  return res.json() as Promise<Mail[]>;
}

/** Waits for the `count`th mail. Mail is sent after the response, so it can arrive late. */
export async function mail(email: string, count = 1): Promise<Mail> {
  let mails: Mail[] = [];
  await expect
    .poll(async () => (mails = await inbox(email)).length, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(count);
  return mails[count - 1];
}

/** As a path, so the browser stays on the Vite origin. */
export function linkIn(mail: Mail) {
  const url = new URL(/(https?:\/\/\S+)/.exec(mail.text)![1]);
  return url.pathname + url.search;
}

/** Leaves the page on "Check your inbox". */
export async function signUp(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login?mode=signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.locator("form").getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: /check your inbox/i })).toBeVisible();
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  // Wait for the response, or navigating cancels it before the cookie is set.
  const answer = page.waitForResponse((r) => r.url().includes("/api/auth/sign-in/email"));
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  // On success the app leaves /login; let it, or the next goto races that redirect.
  if ((await answer).ok()) await expect(page).not.toHaveURL(/\/login/);
}

/** Waits until the server has ended the session. */
export async function logOut(page: Page) {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Log out" }).click();
  const answer = page.waitForResponse((r) => r.url().includes("/api/auth/sign-out"));
  await page.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await answer;
}

/** Signs up and follows the confirm link. */
export async function member(page: Page, email = newEmail()) {
  await signUp(page, email);
  await page.goto(linkIn(await mail(email)));
  await expectSignedIn(page);
  return email;
}

/** Settings only loads when signed in. */
export async function expectSignedIn(page: Page) {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: /^settings/i })).toBeVisible();
}

export async function expectSignedOut(page: Page) {
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /^settings/i })).toHaveCount(0);
}

export async function handleOf(page: Page) {
  const res = await page.request.get("/api/auth/get-session");
  const { user } = (await res.json()) as { user: { handle: string } };
  return user.handle;
}

/** The fake TMDB returns the same results for every search; Fight Club (550) is first. */
export async function addTitle(
  page: Page,
  {
    title = "Fight Club",
    score,
    tag,
    note,
  }: { title?: string; score?: number; tag?: string; note?: string } = {},
) {
  await page.goto("/archive");
  await page.getByRole("button", { name: "Add title" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Search TMDB" }).fill("fight");
  await dialog.getByRole("button", { name: new RegExp(`^${title}`) }).click();

  await dialog
    .getByRole("group", { name: "Status" })
    .getByRole("button", { name: "Watched" })
    .click();
  if (score) await dialog.getByRole("button", { name: `${score} out of 10` }).click();
  if (note) await dialog.getByPlaceholder(/who you watched it with/i).fill(note);
  if (tag) {
    await dialog.getByRole("textbox", { name: "Add a tag" }).fill(tag);
    await dialog.getByRole("textbox", { name: "Add a tag" }).press("Enter");
  }
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page).toHaveURL(/\/archive\/(film|show)\/\d+/);
}
