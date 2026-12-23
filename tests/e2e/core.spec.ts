import { readFile } from "node:fs/promises";

import { addTitle, expect, handleOf, member, signIn, stranger, test } from "./support";

/**
 * Archive, lists, friends, export, and signed-out guards. The fake TMDB always returns Fight Club first.
 */

test.describe("archive", () => {
  test("search, pick, rate and tag a title; it's in the archive and stays there", async ({
    page,
  }) => {
    await member(page);
    await addTitle(page, { score: 8, tag: "heist", note: "Saw it twice" });

    await expect(page).toHaveURL(/\/archive\/film\/\d+$/);
    await expect(page.getByRole("blockquote")).toHaveText("Saw it twice");
    await expect(page.getByRole("link", { name: "#heist" })).toBeVisible();

    await page.goto("/archive");

    const archive = page.getByRole("list", { name: "Archive" });
    await expect(archive.getByRole("link", { name: /Fight Club 1999/ })).toBeVisible();
    await expect(archive.getByLabel("Rated 8 out of 10")).toBeVisible();

    // Reload, so it comes from the database.
    await page.reload();
    await expect(archive.getByRole("link", { name: /Fight Club 1999/ })).toBeVisible();
  });

  test("search marks a title you already have", async ({ page }) => {
    await member(page);
    await addTitle(page);

    await page.goto("/archive");
    await page.getByRole("button", { name: "Add title" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Search TMDB" }).fill("fight");
    await expect(dialog.getByRole("link", { name: /^Fight Club.*In your archive/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /^Fight Club/ })).toHaveCount(0);
  });
});

test.describe("lists", () => {
  test("make a list, add a title to it, take it out again", async ({ page }) => {
    await member(page);
    await page.goto("/lists");
    await page.getByRole("button", { name: "New list" }).click();
    await page.getByRole("textbox", { name: "List name" }).fill("Heist night");
    await page.getByRole("button", { name: "Create list" }).click();

    await expect(page).toHaveURL(/\/lists\/[^/]+$/);
    await expect(page.getByRole("heading", { name: /Heist night/ })).toBeVisible();

    await page.getByRole("button", { name: "Add titles" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Search TMDB" }).fill("fight");
    await dialog.getByRole("button", { name: /^Fight Club/ }).click();
    await expect(dialog.getByText("1 added")).toBeVisible();
    await page.keyboard.press("Escape");

    const remove = page.getByRole("button", { name: "Remove Fight Club from this list" });
    await expect(remove).toBeAttached();
    await page.reload();
    await expect(remove).toBeAttached();

    await remove.click({ force: true }); // shown on hover on desktop
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /remove/i })
      .click();
    await expect(remove).toHaveCount(0);
    await page.reload();
    await expect(remove).toHaveCount(0);
  });

  test("lists are listed, and survive a reload", async ({ page }) => {
    await member(page);
    await page.goto("/lists");
    await page.getByRole("button", { name: "New list" }).click();
    await page.getByRole("textbox", { name: "List name" }).fill("Sunday films");
    await page.getByRole("button", { name: "Create list" }).click();
    await expect(page).toHaveURL(/\/lists\/[^/]+$/);

    await page.goto("/lists");
    await expect(page.getByText("Sunday films")).toBeVisible();
  });
});

test.describe("friends", () => {
  test("one asks, the other accepts, and both are friends", async ({ page, browser }) => {
    await member(page);
    const theirs = await stranger(browser);
    await member(theirs);
    const handle = await handleOf(theirs);

    await page.goto("/friends");
    await page.getByPlaceholder("Find someone by handle…").fill(handle);
    await page.getByRole("button", { name: "Add friend" }).click();
    await expect(page.getByText("Requested")).toBeVisible();

    await theirs.goto("/friends");
    await theirs.getByRole("button", { name: "Accept" }).click();
    await expect(theirs.getByText("Friends", { exact: true }).first()).toBeVisible();

    await page.goto(`/u/${handle}`);
    await expect(page.getByRole("button", { name: /^Friends/ })).toBeVisible();

    await theirs.context().close();
  });
});

test.describe("your data", () => {
  test("export downloads your archive as JSON and CSV", async ({ page }) => {
    await member(page);
    await addTitle(page, { score: 9 });
    await page.goto("/settings");

    for (const format of ["JSON", "CSV"]) {
      const download = page.waitForEvent("download");
      await page.getByRole("link", { name: format }).click();
      const file = await (await download).path();
      expect(await readFile(file, "utf8")).toContain("Fight Club");
    }
  });
});

test.describe("import", () => {
  test("cancel, resume, refresh: every title still arrives, once", async ({ page }) => {
    await member(page);
    // The fake TMDB doesn't know these, so artwork retries keep the import running a while.
    const items = Array.from({ length: 30 }, (_, i) => ({
      tmdbKey: `movie:${9000 + i}`,
      type: "film",
      title: `Import ${i}`,
      year: 2001,
      status: "watched",
    }));
    await page.locator('input[type="file"]').setInputFiles({
      name: "reelm.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ items })),
    });

    const dialog = page.getByRole("dialog", { name: "Importing your archive" });
    await dialog.getByRole("button", { name: "Cancel import" }).click();
    await expect(dialog.getByText("Import cancelled.")).toBeVisible();

    // Still there after a refresh, and resumable without the file.
    await page.reload();
    await page.getByRole("button", { name: "Import cancelled" }).click();
    await dialog.getByRole("button", { name: "Resume" }).click();
    await expect(dialog.getByRole("button", { name: "Cancel import" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "Import finished" })).toBeVisible({
      timeout: 40_000,
    });
    const res = await page.request.get("/api/items");
    expect(((await res.json()) as { total: number }).total).toBe(30);
  });
});

test.describe("signed out", () => {
  for (const path of ["/archive", "/lists", "/friends", "/settings", "/stats", "/watching"]) {
    test(`${path} sends you to the landing page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("link", { name: "Start your archive" }).first()).toBeVisible();
    });
  }

  test("the API refuses without a session", async ({ page }) => {
    for (const path of ["/api/items", "/api/lists", "/api/friends", "/api/export?format=json"]) {
      expect((await page.request.get(path)).status(), path).toBe(401);
    }
  });

  test("signing back in brings your archive back", async ({ page }) => {
    const email = await member(page);
    await addTitle(page);
    await page.context().clearCookies();
    await page.goto("/archive");
    await expect(page).toHaveURL(/\/$/);

    await signIn(page, email);
    await page.goto("/archive");
    await expect(
      page.getByRole("list", { name: "Archive" }).getByRole("link", { name: /Fight Club 1999/ }),
    ).toBeVisible();
  });
});
