import {
  PASSWORD,
  expect,
  expectSignedIn,
  expectSignedOut,
  inbox,
  linkIn,
  logOut,
  mail,
  member,
  newEmail,
  signIn,
  signUp,
  test,
} from "./support";

/**
 * Email and password through the real pages. Google needs a real account, so the API tests cover it.
 */

test.describe("sign up", () => {
  test("lands on 'check your inbox', and the confirm link signs you in", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    await expect(page.getByText(email)).toBeVisible();

    await expectSignedOut(page);

    const confirm = await mail(email);
    expect(confirm.subject).toBe("Confirm your email for Reelm");
    await page.goto(linkIn(confirm));
    await expectSignedIn(page);
  });

  test("refuses a sign-in before the email is confirmed, and sends a fresh link", async ({
    page,
  }) => {
    const email = newEmail();
    await signUp(page, email);
    await mail(email);

    await signIn(page, email);
    await expect(page.getByRole("alert")).toContainText("Confirm your email first");
    const fresh = await mail(email, 2);
    expect(fresh.subject).toBe("Confirm your email for Reelm");

    await page.goto(linkIn(fresh));
    await expectSignedIn(page);
  });

  test("signing up again before confirming sends a new link; the newest password wins", async ({
    page,
  }) => {
    const email = newEmail();
    await signUp(page, email, "first password");
    await mail(email);

    await page.getByRole("button", { name: "Use a different email" }).click();
    await page.getByLabel("Password", { exact: true }).fill("second password");
    await page.locator("form").getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { name: /check your inbox/i })).toBeVisible();

    const second = await mail(email, 2);
    expect(second.subject).toBe("Confirm your email for Reelm");
    await page.goto(linkIn(second));
    await expectSignedIn(page);

    await page.context().clearCookies();
    await signIn(page, email, "first password");
    await expect(page.getByRole("alert")).toBeVisible();
    await signIn(page, email, "second password");
    await expectSignedIn(page);
  });

  test("'Send it again' sends another confirm link", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    await mail(email);
    await page.getByRole("button", { name: "Send it again" }).click();
    await expect(page.getByRole("button", { name: "Sent again" })).toBeDisabled();
    expect((await mail(email, 2)).subject).toBe("Confirm your email for Reelm");
  });

  test("a confirmed address looks the same on the form, and its owner is told", async ({
    page,
  }) => {
    const email = await member(page);
    await page.context().clearCookies();

    await signUp(page, email, "a stranger's password");
    const notice = await mail(email, 2);
    expect(notice.subject).toBe("You already have a Reelm account");

    await signIn(page, email, "a stranger's password");
    await expect(page.getByRole("alert")).toBeVisible();
    await signIn(page, email);
    await expectSignedIn(page);
  });

  test("a broken confirm link explains itself on the login page", async ({ page }) => {
    await page.goto("/api/auth/verify-email?token=not-a-token&callbackURL=%2F");
    await expect(page).toHaveURL(/\/login\?error=/);
    await expect(page.getByRole("alert")).toContainText("doesn't work anymore");
  });
});

test.describe("sign in", () => {
  test("a wrong password says so, and nothing more", async ({ page }) => {
    const email = await member(page);
    await page.context().clearCookies();

    await signIn(page, email, "wrong password");
    await expect(page.getByRole("alert")).toBeVisible();
    await expectSignedOut(page);
  });

  test("remembers email as the last way in", async ({ page }) => {
    const email = await member(page);
    await page.context().clearCookies();
    await signIn(page, email);
    await expectSignedIn(page);

    await logOut(page);
    await page.goto("/login");
    await expect(page.getByText("Last used")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeFocused();
  });
});

test.describe("forgot password", () => {
  test("the emailed link sets a new password; the old one stops working", async ({ page }) => {
    const email = await member(page);
    await page.context().clearCookies();

    await page.goto("/login");
    await page.getByRole("button", { name: "Forgot it?" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText(email)).toBeVisible();

    const reset = await mail(email, 2);
    expect(reset.subject).toBe("Reset your Reelm password");
    await page.goto(linkIn(reset));
    await expect(page).toHaveURL(/\/reset\?token=/);
    await page.getByLabel("New password").fill("brand new password");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(page.getByText(/new password is saved/i)).toBeVisible();

    await signIn(page, email, PASSWORD);
    await expect(page.getByRole("alert")).toBeVisible();
    await signIn(page, email, "brand new password");
    await expectSignedIn(page);
  });

  test("asking for an unknown address answers the same, and sends nothing", async ({ page }) => {
    const email = newEmail("ghost");
    await page.goto("/login?mode=forgot");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText(email)).toBeVisible();
    await page.waitForTimeout(500);
    expect(await inbox(email)).toHaveLength(0);
  });

  test("a reset link also confirms an address that never was", async ({ page }) => {
    const email = newEmail();
    await signUp(page, email);
    await mail(email);

    await page.goto("/login?mode=forgot");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await page.goto(linkIn(await mail(email, 2)));
    await page.getByLabel("New password").fill("brand new password");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(page.getByText(/new password is saved/i)).toBeVisible();

    await signIn(page, email, "brand new password");
    await expectSignedIn(page);
  });
});

test.describe("leaving", () => {
  test("log out asks first; Cancel keeps you in", async ({ page }) => {
    await member(page);
    await page.getByRole("button", { name: "Log out" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Log out of Reelm?");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expectSignedIn(page);

    await logOut(page);
    await expectSignedOut(page);
  });

  test("deleting the account needs the phrase typed, then the account is gone", async ({
    page,
  }) => {
    const email = await member(page);
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: "Delete account" });

    await expect(confirm).toBeDisabled();
    await dialog.getByRole("textbox").fill("delete my acc");
    await expect(confirm).toBeDisabled();
    await dialog.getByRole("textbox").fill("  Delete My Account ");
    await expect(confirm).toBeEnabled();
    await confirm.click();

    await expect(page).toHaveURL(/\/$/);
    await expectSignedOut(page);
    await signIn(page, email);
    await expect(page.getByRole("alert")).toBeVisible();
  });
});
