import { refs, test } from "./fixtures";
import { signIn } from "./support/signIn";
import { SCREENS } from "./support/screens";

// next dev compiles each page on its first request, which can take longer than a test's timeouts.
// Visit every screen once (as the admin, who can see them all) before the browsers start.
test("compile every screen once before the tests run", async ({ page }) => {
  test.setTimeout(600_000);
  await signIn(page, refs.members.admin.auth.email);
  for (const { url } of SCREENS) await page.goto(url, { timeout: 180_000 });
  // Not screens, but a ticket checkout passes through them within one expect's timeout.
  const jam = `/jam/${refs.jams.officialNext.id}`;
  for (const url of [`/api${jam}/tickets/checkout`, `${jam}/tickets/pay`, `${jam}/tickets/complete`]) {
    await page.request.get(url, { maxRedirects: 0, timeout: 180_000 });
  }
});
