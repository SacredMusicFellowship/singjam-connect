import { orderFacets, type FacetOrder } from "@singjam/core";
import type { Facet, FacetOptionNode } from "./FacetedBrowser.types";

const MAX_MATCHES = 12;

export type FacetMatch = { key: string; label: string; value: string; count: number; selected: boolean };

const flat = (options: FacetOptionNode[]): FacetOptionNode[] => options.flatMap((o) => [o, ...flat(o.children ?? [])]);

// Options in any filter whose name contains the text: names starting with it first, then most results.
export function findFacetOptions(facets: Facet[], text: string): FacetMatch[] {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const later = (m: FacetMatch) => Number(!m.value.toLowerCase().startsWith(q));
  return facets.flatMap((f) => {
    if (f.kind !== "options") return [];
    // An option under two parents is still one filter.
    const byValue = new Map(flat(f.options).map((o) => [o.value, o]));
    return [...byValue.values()].filter((o) => o.value.toLowerCase().includes(q))
      .map((o) => ({ key: f.key, label: f.label, value: o.value, count: o.count, selected: f.selected.includes(o.value) }));
  }).sort((a, b) => later(a) - later(b) || b.count - a.count).slice(0, MAX_MATCHES);
}

export function orderOptions(options: FacetOptionNode[], order: FacetOrder): FacetOptionNode[] {
  return (orderFacets(options, order) as FacetOptionNode[]).map((o) => (o.children ? { ...o, children: orderOptions(o.children, order) } : o));
}
