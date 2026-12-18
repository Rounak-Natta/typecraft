import { expect, it } from "vitest";
import { fresh, defaults, papers, machines, words } from "./model";
it("has four sheets and four machines", () => {
  expect(new Set(papers).size).toBe(4);
  expect(new Set(machines).size).toBe(4);
});
it("creates independent blank notes", () => {
  const a = fresh(defaults),
    b = fresh(defaults);
  a.pages[0] = "x";
  expect(b.pages).toEqual([""]);
  expect(a.id).not.toBe(b.id);
});
it("counts whitespace-separated words", () =>
  expect(words("  one   two\nthree ")).toBe(3));
