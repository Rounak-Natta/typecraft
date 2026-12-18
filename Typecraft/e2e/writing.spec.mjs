import { test, expect } from "@playwright/test";
for (const width of [1366, 820, 390]) {
  test("Studio at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("http://localhost:5173");
    const area = page.getByRole("textbox");
    const button = (name) => page.getByRole("button", { name, exact: true });
    await area.pressSequentially("Once upon");
    await area.press("Enter");
    await area.pressSequentially("a time");
    await expect(button("Saved locally")).toBeVisible();
    await page.reload();
    await expect(area).toHaveValue("Once upon\na time");
    await button("Paper").click();
    await button("Office Manuscript").click();
    await button("Typewriter").click();
    await button("The Portable").click();
    await expect(area).toHaveValue("Once upon\na time");
    await button("Focus mode").click();
    await expect(button("Settings")).toBeHidden();
    await button("More").click();
    await page.getByText("Export", { exact: false }).first().click();
    const download = page.waitForEvent("download");
    await button("Download TXT").click();
    expect((await download).suggestedFilename()).toContain(".txt");
  });
}
