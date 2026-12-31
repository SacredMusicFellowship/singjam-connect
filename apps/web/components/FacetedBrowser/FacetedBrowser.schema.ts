import * as z from "zod/mini";
import { paginationSchema } from "@/components/Pagination/Pagination.schema";

const facetOptionSchema = z.object({
  value: z.string(),
  count: z.int().check(z.nonnegative()),
  // Narrower options, listed under this one.
  get children() {
    return z.optional(z.array(facetOptionSchema));
  },
});

const optionsFacetSchema = z.object({
  kind: z.literal("options"),
  key: z.string(),
  label: z.string(),
  options: z.array(facetOptionSchema),
  selected: z.array(z.string()),
});

const rangeFacetSchema = z.object({
  kind: z.literal("range"),
  key: z.string(),
  label: z.string(),
  // The ends of what's listed, shown as hints.
  min: z.nullable(z.number()),
  max: z.nullable(z.number()),
  from: z.string(),
  to: z.string(),
});

export const facetSchema = z.discriminatedUnion("kind", [optionsFacetSchema, rangeFacetSchema]);

export const facetedBrowserSchema = z.extend(paginationSchema, {
  facets: z.array(facetSchema),
  // Filters in a column beside the results; otherwise behind the Filters button at any width.
  column: z.boolean(),
  loading: z.boolean(),
  error: z.nullable(z.string()),
  emptyText: z.string(),
});
