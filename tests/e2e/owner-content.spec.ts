import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { isIsolated, ownerState, whyNot } from "./isolated-admin";

/**
 * What the owner does in the back office, and what visitors then see. Every
 * test takes away what it has added.
 */
test.describe("the owner changes the site", () => {
  test.skip(!isIsolated, whyNot);
  test.use({ storageState: ownerState || { cookies: [], origins: [] } });
  // One after the other: they share a database and the order of its lists.
  test.describe.configure({ mode: "default", timeout: 180_000 });

  const mark = Date.now().toString(36);

  const openView = async (page: Page, view: string) => {
    await page.goto(`/admin?view=${view}`, { waitUntil: "networkidle" });
  };

  /** The text of a public page, without scripts, as visitors read it. */
  const read = async (page: Page, path: string) => {
    // The server may close a kept connection just when it is used again.
    const response = await page.request.get(path, { maxRetries: 2 });
    const html = await response.text();
    const main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? "";
    return main
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<[^>]+>/g, "\n")
      .replaceAll("&amp;", "&")
      .replaceAll("&#x27;", "'");
  };

  // The first visit after a change can still get the page from before.
  const expectOnSite = (page: Page, path: string, text: string | RegExp) =>
    expect.poll(() => read(page, path), { timeout: 30_000 }).toMatch(text);
  const expectNotOnSite = (page: Page, path: string, text: RegExp) =>
    expect.poll(() => read(page, path), { timeout: 30_000 }).not.toMatch(text);

  const saved = (page: Page) => page.getByText(/^Saved\./).first();

  /** Deletes an entry of a list, and answers the question about it. */
  const remove = async (page: Page, title: string) => {
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: `Delete ${title}` }).click();
    await expect(page.getByText("Deleted.")).toBeVisible();
  };

  test("a new chapter joins the flight, moves, hides, and goes", async ({
    page,
  }) => {
    const title = `A chapter from the test ${mark}`;
    await openView(page, "story_chapters");
    const start = page.getByRole("button", { name: /Copy the story/ });
    if (await start.isVisible()) {
      await start.click();
      await expect(page.getByText("The story is here now.")).toBeVisible();
    }

    await page.getByRole("button", { name: "Add a chapter" }).click();
    await page.getByRole("radio", { name: "Library" }).check({ force: true });
    await page.getByLabel("Name on the route").fill("The test");
    await page.getByLabel(/^Title/).fill(title);
    await page.getByLabel(/^Text(?! of)/).fill("It only exists here.");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();

    // New chapters come right before the Earth.
    const titles = () => page.locator("ol > li h3").allTextContents();
    expect((await titles()).at(-2)).toBe(title);
    await page.getByRole("button", { name: `Move ${title} up` }).click();
    await expect(page.getByText(/^Order saved/)).toBeVisible();
    expect((await titles()).at(-3)).toBe(title);
    await expectOnSite(page, "/", title);
    const html = await (await page.request.get("/")).text();
    expect(html).toContain("/flight/v1/stills/library-wide-1280.webp");
    expect(html).toContain('id="library"');

    await page.getByRole("button", { name: `Hide ${title}` }).click();
    await expect(page.getByText(/^Hidden\./)).toBeVisible();
    await expectNotOnSite(page, "/", new RegExp(title));
    await page.getByRole("button", { name: `Show ${title}` }).click();
    await expectOnSite(page, "/", title);

    await remove(page, title);
    await expectNotOnSite(page, "/", new RegExp(title));
  });

  test("the first screen follows the home intro", async ({ page }) => {
    const change = async (line: string, button: string) => {
      await openView(page, "story_chapters");
      await page.getByRole("button", { name: /^Edit the start/ }).click();
      await page.getByLabel(/^Sentence below your name/).fill(line);
      await page.getByLabel(/^Button that starts/).fill(button);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(saved(page)).toBeVisible();
    };

    await change(`A sentence from the test ${mark}`, "Fly with me");
    await expectOnSite(page, "/", `A sentence from the test ${mark}`);
    await expectOnSite(page, "/", "Fly with me");

    // Without a text of its own, the site goes back to the built-in one.
    await change("", "");
    await expectOnSite(page, "/", "I build the digital side of it.");
  });

  test("a new job, with several points, stands first", async ({ page }) => {
    const role = `Test pilot ${mark}`;
    await openView(page, "experience");
    await page.getByRole("button", { name: "Add a job" }).click();
    await page.getByLabel("Company", { exact: true }).fill("Clouds and Sons");
    await page.getByLabel(/^Role/).fill(`${role} | Night flights`);
    await page.getByLabel(/^Start/).fill("Jan 2027");
    await page.getByLabel(/^End/).fill("Present");
    // Typed like a person would: with spaces and new lines.
    await page.getByLabel(/^What you did/).click();
    await page.keyboard.type("Flew over the sea");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Came back in the morning");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();

    const entry = `${role} | Night flights`;
    await expect(page.locator("li h3").first()).toHaveText(entry);
    await expectOnSite(page, "/experience", role);
    const text = await read(page, "/experience");
    expect(text).toMatch(/\n\s*Flew over the sea\s*\n/);
    expect(text).toMatch(/\n\s*Came back in the morning\s*\n/);
    expect(text).toContain("Since January 2027");

    await remove(page, entry);
    await expectNotOnSite(page, "/experience", new RegExp(role));
  });

  test("studies, certificates, skills and links have one place each", async ({
    page,
  }) => {
    await openView(page, "education");
    await page.getByRole("button", { name: "Add a degree" }).click();
    await page.getByLabel(/^Degree/).fill(`Diploma of the test ${mark}`);
    await page.getByLabel(/^School/).fill("Cloud School");
    await page.getByLabel(/^Start/).fill("Sep 2027");
    await page.getByLabel(/^End/).fill("Jun 2028");
    await page.getByLabel(/^Text/).fill("Winds, maps and patience.");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();
    await expectOnSite(page, "/education", `Diploma of the test ${mark}`);
    const education = await read(page, "/education");
    expect(education).toContain("Cloud School, September 2027 to June 2028");
    expect(education).toContain("Winds, maps and patience.");
    await expectOnSite(page, "/resume", `Diploma of the test ${mark}`);
    await remove(page, `Diploma of the test ${mark}`);
    await expectNotOnSite(page, "/education", /Diploma of the test/);

    await openView(page, "certifications");
    await page.getByRole("button", { name: "Add a certificate" }).click();
    await page.getByLabel(/^Name/).fill(`Certificate of the test ${mark}`);
    await page.getByLabel(/^Issued by/).fill("Cloud Office");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();
    await expectOnSite(page, "/certifications", `of the test ${mark}`);
    await remove(page, `Certificate of the test ${mark}`);

    await openView(page, "skills");
    await page.getByRole("button", { name: "Add a skill" }).click();
    await page.getByLabel(/^Skill/).fill(`Cloud reading ${mark}`);
    await page.getByLabel(/^Group/).fill(`Weather ${mark}`);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();
    await expectOnSite(page, "/expertise", `Weather ${mark}`);
    await expectOnSite(page, "/expertise", `Cloud reading ${mark}`);
    await remove(page, `Cloud reading ${mark}`);

    await openView(page, "social_links");
    await page.getByRole("button", { name: "Add a link" }).click();
    await page.getByLabel(/^Name/).fill(`Logbook ${mark}`);
    await page.getByLabel(/^Address/).fill("https://example.com/logbook");
    await page.getByLabel(/^Short code/).fill(`logbook-${mark}`);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();
    await expectOnSite(page, "/contact", `Logbook ${mark}`);
    await remove(page, `Logbook ${mark}`);
    await expectNotOnSite(page, "/contact", new RegExp(`Logbook ${mark}`));
  });

  test("an earlier version can come back", async ({ page }) => {
    await openView(page, "education");
    const edit = page.getByRole("button", { name: /^Edit / }).first();
    await edit.click();
    const status = page.getByLabel(/^Result or status/);
    const before = await status.inputValue();
    await status.fill(`Changed by the test ${mark}`);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();

    await edit.click();
    await expect(status).toHaveValue(`Changed by the test ${mark}`);
    await page.locator("details", { hasText: "status" }).last().scrollIntoViewIfNeeded();
    const latest = page.locator("ol details").first();
    await latest.locator("summary").click();
    await latest.getByRole("button", { name: /^Go back/ }).click();
    await expect(status).toHaveValue(before);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(saved(page)).toBeVisible();
  });

  test("a new project gets its texts and goes online with its world", async ({
    page,
  }) => {
    const name = `Cloud Atlas ${mark}`;
    await page.goto("/admin", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^Add a project/ }).click();
    await page.getByLabel(/^Title/).fill(`${name} — Maps of the Sky`);
    await expect(page.getByLabel(/^Address/)).toHaveValue(
      `cloud-atlas-${mark}-maps-of-the-sky`,
    );
    await page.getByLabel(/^Summary/).fill("Maps for people who look up.");
    await page.getByLabel(/^Type/).fill("Travel guide");
    await page.getByLabel(/^Topics/).fill("Travel");
    await page.getByRole("radio", { name: "Library" }).check({ force: true });
    await page.getByRole("button", { name: "Save" }).click();
    await page.waitForURL(/\/admin\/projects\/[0-9a-f-]+$/);

    // It says what is missing, and refuses to go online without it.
    const save = page.getByRole("button", { name: "Save", exact: true });
    const tab = (label: string | RegExp) =>
      page
        .getByRole("navigation", { name: "Project workspace" })
        .getByRole("button", { name: label });
    await tab("Publishing").click();
    await expect(page.getByText("Write at least one section")).toBeVisible();
    await page.getByLabel("State").selectOption("published");
    await expect(save).toBeDisabled();

    await tab(/^Case Study/).click();
    const section = page.locator("form", { hasText: "Save section" });
    await section.getByLabel(/^Title/).fill("Why maps of the sky");
    await section.getByLabel(/^Text/).fill("The ground is well known.");
    await section.getByRole("button", { name: "Save section" }).click();
    await expect(section.getByText(/^Saved\./)).toBeVisible();

    await tab("Links").click();
    await page.getByRole("button", { name: "Add a link" }).click();
    await page.getByLabel(/^Kind/).first().selectOption("external");
    await page.getByLabel(/^Address/).fill("https://example.com/atlas");
    await page.getByLabel(/^Text of the link/).fill("Open the atlas");

    await tab("Publishing").click();
    await expect(page.getByText("Everything is there.")).toBeVisible();
    await save.click();
    await expect(page.getByText(/^Everything is saved\. The site/)).toBeVisible();

    const path = `/projects/cloud-atlas-${mark}-maps-of-the-sky`;
    await expectOnSite(page, "/projects", name);
    await expectOnSite(page, path, "The ground is well known.");
    await expectOnSite(page, path, "Open the atlas");
    const html = await (await page.request.get(path)).text();
    expect(html).toContain("/flight/v1/stills/library-wide-1280.webp");

    // The texts are still there after a look at another tab.
    await tab(/^Case Study/).click();
    await expect(section.getByLabel(/^Text/)).toHaveValue(
      "The ground is well known.",
    );

    await tab("Publishing").click();
    await page.getByLabel("State").selectOption("archived");
    await save.click();
    await expect(page.getByText(/not on the site yet/)).toBeVisible();
    await expectNotOnSite(page, "/projects", new RegExp(name));
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByPlaceholder(`cloud-atlas-${mark}-maps-of-the-sky`)
      .fill(`cloud-atlas-${mark}-maps-of-the-sky`);
    await page.getByRole("button", { name: /^Permanently delete/ }).click();
    await page.waitForURL(/\/admin$/);
  });

  test("the projects change places", async ({ page }) => {
    await openView(page, "project_builder");
    const titles = () => page.locator("ol").first().locator("h3").allTextContents();
    const [first, second] = await titles();
    await page.getByRole("button", { name: `Move ${first} down` }).click();
    await expect(page.getByText(/^Order saved/)).toBeVisible();
    expect((await titles()).slice(0, 2)).toEqual([second, first]);
    await expect
      .poll(async () => {
        const text = await read(page, "/projects");
        const at = (title: string) => text.indexOf(title.split(" — ")[0]);
        return at(second) < at(first);
      })
      .toBe(true);
    await page.getByRole("button", { name: `Move ${first} up` }).click();
    await expect.poll(titles).toEqual(expect.arrayContaining([first, second]));
  });

  test("a page changes its world, and a block hides and comes back", async ({
    page,
  }) => {
    const world = async (name: string | RegExp) => {
      await openView(page, "page_builder");
      await page.getByRole("combobox", { name: "Page" }).selectOption({
        label: "Expertise",
      });
      await page.getByRole("button", { name: "Edit page settings" }).click();
      await page.getByRole("radio", { name }).check({ force: true });
      await page.getByRole("button", { name: "Save" }).click();
      await expect(saved(page)).toBeVisible();
    };
    const picture = async () =>
      /stills\/(\w+)-wide/.exec(
        await (await page.request.get("/expertise")).text(),
      )?.[1];

    await world("London");
    await expect.poll(picture).toBe("london");
    await world(/^Chosen by the site/);
    await expect.poll(picture).toBe("sousse");

    await openView(page, "page_builder");
    await page.getByRole("combobox", { name: "Page" }).selectOption({
      label: "About",
    });
    const block = page.locator("article", { hasText: "Volunteering" });
    await block.getByRole("button", { name: "Hide" }).click();
    await expect(block.getByRole("button", { name: "Show" })).toBeVisible();
    await expect
      .poll(async () => (await page.request.get("/about")).text())
      .not.toContain('id="volunteering"');
    await block.getByRole("button", { name: "Show" }).click();
    await expect
      .poll(async () => (await page.request.get("/about")).text())
      .toContain('id="volunteering"');
  });

  test("everything can be reached on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openView(page, "overview");
    const menu = page.getByRole("navigation", { name: "CMS sections" });
    await expect(menu).toBeHidden();

    for (const [name, title] of [
      ["Home story", "Home story"],
      ["Work experience", "Work experience"],
      ["Project Hub", "Project Hub"],
      ["Page Builder", "Page Builder"],
      ["Media Library", "Media Library"],
    ]) {
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await menu.getByRole("button", { name }).click();
      await expect(menu).toBeHidden();
      await expect(
        page.getByRole("heading", { level: 2, name: title }),
      ).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect(overflow, name).toBeLessThanOrEqual(0);
    }
  });

  for (const view of [
    "story_chapters",
    "project_builder",
    "page_builder",
    "experience",
    "resumes",
  ]) {
    test(`${view} can be used by everybody`, async ({ page }) => {
      await openView(page, view);
      const results = await new AxeBuilder({ page }).analyze();
      expect(
        results.violations.filter(({ impact }) =>
          ["critical", "serious"].includes(impact ?? ""),
        ),
      ).toEqual([]);
    });
  }
});
