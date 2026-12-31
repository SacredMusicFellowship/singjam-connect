import type * as z from "zod/mini";
import type { paginationSchema } from "./Pagination.schema";

export type PaginationData = z.infer<typeof paginationSchema>;
