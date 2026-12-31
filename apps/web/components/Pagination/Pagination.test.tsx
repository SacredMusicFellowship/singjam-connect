import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Pagination from "./Pagination";
import { paginationSchema } from "./Pagination.schema";
import type { PaginationData } from "./Pagination.types";

const html = (props: Partial<PaginationData>) =>
  renderToStaticMarkup(<Pagination page={1} size={20} total={128} unit="song" onPage={() => {}} onSize={() => {}} {...props} />);
const button = (markup: string, label: string) => markup.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0];

describe("Pagination", () => {
  it("offers the page either side, with dots where more lie beyond", () => {
    const markup = html({ page: 4 });
    expect([...markup.matchAll(/aria-label="Page (\d+)"/g)].map((m) => m[1])).toEqual(["3", "4", "5"]);
    expect(button(markup, "Page 4")).toContain('aria-current="page"');
    expect(markup.match(/…/g)).toHaveLength(2);
  });

  it("turns off the steps that lead nowhere on the first and last page", () => {
    const off = (markup: string) => ["First page", "Previous page", "Next page", "Last page"].filter((l) => button(markup, l)?.includes("disabled="));
    expect(off(html({ page: 1 }))).toEqual(["First page", "Previous page"]);
    expect(off(html({ page: 7 }))).toEqual(["Next page", "Last page"]);
    expect(off(html({ page: 3 }))).toEqual([]);
  });

  it("says which page of how many on a phone", () => {
    expect(html({ page: 3 })).toContain("3 of 7");
    expect(html({ page: 3 })).toContain("20 per page</option>");
  });

  it("shows no page numbers when it all fits, and nothing for ten or fewer", () => {
    expect(html({ total: 15 })).not.toContain("<nav");
    expect(html({ total: 15 })).toContain("Songs per page");
    expect(html({ total: 10 })).toBe("");
  });

  it("describes a page size it can show", () => {
    expect(paginationSchema.safeParse({ page: 1, size: 20, total: 5, unit: "song" }).success).toBe(true);
    expect(paginationSchema.safeParse({ page: 1, size: 25, total: 5, unit: "song" }).success).toBe(false);
    expect(paginationSchema.safeParse({ page: 0, size: 20, total: 5, unit: "song" }).success).toBe(false);
  });
});
