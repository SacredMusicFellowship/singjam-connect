import type * as z from "zod/mini";
import type { facetedBrowserSchema, facetSchema } from "./FacetedBrowser.schema";

export type FacetedBrowserData = z.infer<typeof facetedBrowserSchema>;
export type Facet = z.infer<typeof facetSchema>;
export type OptionsFacet = Extract<Facet, { kind: "options" }>;
export type RangeFacet = Extract<Facet, { kind: "range" }>;
export type FacetOptionNode = OptionsFacet["options"][number];
