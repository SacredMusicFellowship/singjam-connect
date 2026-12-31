import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import FacetedBrowser from "./FacetedBrowser";
import { facetedBrowserSchema } from "./FacetedBrowser.schema";
import type { Facet, FacetedBrowserData } from "./FacetedBrowser.types";

const colours: Facet = {
  kind: "options", key: "colour", label: "Colour", selected: [],
  options: Array.from({ length: 12 }, (_, i) => ({ value: `Colour ${i + 1}`, count: 20 - i, ...(i === 0 ? { children: [{ value: "Navy", count: 2 }] } : {}) })),
};
const years: Facet = { kind: "range", key: "year", label: "Year", min: 1890, max: 2020, from: "", to: "" };
const data: FacetedBrowserData = {
  facets: [colours, years], column: true, page: 1, size: 20, total: 128, unit: "kite", loading: false, error: null, emptyText: "No kites match.",
};
const nothing = () => {};
const html = (props: Partial<ComponentProps<typeof FacetedBrowser>> = {}) =>
  renderToStaticMarkup(
    <FacetedBrowser {...data} skeleton={<i>waiting</i>} panelOpen={false} onPanel={nothing} onToggle={nothing} onRange={nothing} onClear={nothing} onPage={nothing} onSize={nothing} onRetry={nothing} {...props}>
      <p>the results</p>
    </FacetedBrowser>,
  );

describe("FacetedBrowser", () => {
  it("lists anything: its count, filters with counts, results and pages", () => {
    const markup = html();
    expect(facetedBrowserSchema.safeParse(data).success).toBe(true);
    expect(markup).toContain("1–20 of 128 kites");
    expect(markup).toContain("the results");
    expect(markup).toContain('aria-label="Pages of kites"');
    expect(markup).toContain('placeholder="1890"');
  });

  it("shows the top 8 of a long filter, and a chosen one further down", () => {
    expect(html()).toContain("Show all 12");
    expect(html()).not.toContain("Colour 11");
    expect(html({ facets: [{ ...colours, selected: ["Colour 11"] }] })).toContain("Colour 11");
  });

  it("opens a parent only when one of its kinds is chosen", () => {
    expect(html()).not.toContain("Navy");
    expect(html({ facets: [{ ...colours, selected: ["Navy"] }] })).toContain("Hide kinds of Colour 1");
  });

  it("shows chosen filters as chips, with Clear all for more than one", () => {
    const one = html({ facets: [{ ...colours, selected: ["Colour 2"] }] });
    expect(one).toContain('aria-label="Remove filter Colour 2"');
    expect(one).not.toContain("Clear all");
    const two = html({ facets: [{ ...colours, selected: ["Colour 2"] }, { ...years, from: "1950" }] });
    expect(two).toContain('aria-label="Remove filter 1950–…"');
    expect(two).toContain("Clear all");
  });

  it("keeps filters behind the button when there's no column", () => {
    expect(html({ column: false })).not.toContain("Colour 1");
    expect(html({ column: false, panelOpen: true })).toContain("Colour 1");
    expect(html({ column: false })).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*Filters/);
  });

  it("gives no numbers while they aren't known", () => {
    for (const p of [{ loading: true }, { error: "Could not load kites." }]) {
      const markup = html({ panelOpen: true, ...p });
      expect(markup).not.toContain("128");
      expect(markup).toContain("Show kites");
    }
    expect(html({ panelOpen: true })).toContain("Show 128 kites");
  });

  it("swaps the results for a skeleton, an error or the empty text", () => {
    expect(html({ loading: true })).toContain("waiting");
    expect(html({ error: "Could not load kites." })).toContain("Try again");
    expect(html({ total: 0 })).toContain("No kites match.");
    for (const p of [{ loading: true }, { error: "x" }, { total: 0 }]) expect(html(p)).not.toContain("the results");
  });
});
