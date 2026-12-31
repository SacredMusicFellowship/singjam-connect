import * as z from "zod/mini";
import { PAGE_SIZES } from "@singjam/core";

export const paginationSchema = z.object({
  page: z.int().check(z.positive()),
  size: z.literal([...PAGE_SIZES]),
  total: z.int().check(z.nonnegative()),
  // What's being listed, in the singular: "song".
  unit: z.string(),
});
