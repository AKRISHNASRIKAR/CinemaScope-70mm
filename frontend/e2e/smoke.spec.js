// The journeys a visitor takes. See playwright.config.js.
import { test, expect } from "@playwright/test";
import { FILM, mockNetwork } from "./mocks.js";

test.describe("with the network mocked", () => {
  // The service worker would answer navigations itself; only the offline
  // test below wants it.
  test.use({ serviceWorkers: "block" });

  test.beforeEach(async ({ context, page }) => {
    await mockNetwork(context);
    page.on("pageerror", (error) => {
      throw error;
    });
  });

  test("home page loads with films", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/CinemaScope/);
    await expect(page.getByText(FILM.title).first()).toBeVisible();
  });

  test("search finds a film and opens it", async ({ page }) => {
    await page.goto("/search");
    const box = page.getByRole("searchbox").or(page.getByRole("textbox")).first();
    await box.fill("fight club");
    await box.press("Enter");
    const result = page.getByRole("link", { name: new RegExp(FILM.title) }).or(page.getByRole("button", { name: new RegExp(FILM.title) })).first();
    await expect(result).toBeVisible();
    await result.click();
    await expect(page).toHaveURL(/\/film\/550/);
  });

  test("film page shows the film", async ({ page }) => {
    await page.goto(`/film/${FILM.id}`);
    await expect(page.getByRole("heading", { name: new RegExp(FILM.title) }).first()).toBeVisible();
    await expect(page.getByText(/insomniac office worker/).first()).toBeVisible();
  });

  test("sign-in page offers every way in", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: /Continue with Google/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Continue with GitHub/ })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Email address" })).toBeVisible();
  });
});

test("offline page appears when the network is gone", async ({ context, page }) => {
  await mockNetwork(context);
  await page.goto("/");
  // Wait for the service worker (registered on load, production builds only).
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // now controlled by the worker
  await context.setOffline(true);
  await page.goto(`/film/${FILM.id}`);
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute("href", /\/film\/550$/);
});

test("a slow page shows 'still loading', then opens by itself", async ({ context, page }) => {
  test.slow();
  await mockNetwork(context);
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();

  // Hold the page for longer than the worker's 6-second timeout, once. (The
  // worker's own fetch arrives here as a "fetch", not a "document".)
  let held = false;
  await context.route(`**/film/${FILM.id}`, async (route) => {
    if (held) return route.fallback();
    held = true;
    await new Promise((resolve) => setTimeout(resolve, 7_000));
    await route.fulfill({ response: await route.fetch() });
  });

  await page.goto(`/film/${FILM.id}`);
  await expect(page.getByRole("heading", { name: "Still loading" })).toBeVisible();
  await expect(page.getByRole("heading", { name: new RegExp(FILM.title) }).first()).toBeVisible({ timeout: 15_000 });
});
