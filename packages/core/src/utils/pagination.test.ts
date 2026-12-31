import { describe, expect, it } from "vitest";
import { pageCount, pageRangeLabel, pageWindow } from "./pagination";

describe("pageCount", () => {
  it("counts a part page, and always has one page", () => {
    expect([pageCount(0, 20), pageCount(20, 20), pageCount(21, 20), pageCount(1245, 50)]).toEqual([1, 1, 2, 25]);
  });
});

describe("pageWindow", () => {
  it("shows the page either side, and dots where more lie beyond", () => {
    expect(pageWindow(3, 7)).toEqual({ numbers: [2, 3, 4], before: true, after: true });
    expect(pageWindow(2, 3)).toEqual({ numbers: [1, 2, 3], before: false, after: false });
  });
  it("leaves out pages that don't exist at either end", () => {
    expect(pageWindow(1, 7)).toEqual({ numbers: [1, 2], before: false, after: true });
    expect(pageWindow(7, 7)).toEqual({ numbers: [6, 7], before: true, after: false });
    expect(pageWindow(1, 1)).toEqual({ numbers: [1], before: false, after: false });
  });
});

describe("pageRangeLabel", () => {
  it("names the rows on this page", () => {
    expect(pageRangeLabel({ page: 2, size: 20, total: 1245, unit: "song" })).toBe("21–40 of 1,245 songs");
    expect(pageRangeLabel({ page: 63, size: 20, total: 1245, unit: "song" })).toBe("1,241–1,245 of 1,245 songs");
  });
  it("is just the count when everything fits", () => {
    expect(pageRangeLabel({ page: 1, size: 20, total: 1, unit: "song" })).toBe("1 song");
    expect(pageRangeLabel({ page: 1, size: 20, total: 0, unit: "setting" })).toBe("0 settings");
  });
});
