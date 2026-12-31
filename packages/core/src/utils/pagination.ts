// Numbered pages of a list: 20 a page, or 10 or 50.
export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 20;

export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

// The page numbers to offer: this page and the one either side, and whether more
// lie beyond them (shown as "…").
export function pageWindow(page: number, pages: number): { numbers: number[]; before: boolean; after: boolean } {
  const numbers = [page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages);
  return { numbers, before: numbers[0] > 1, after: numbers[numbers.length - 1] < pages };
}

// "21–40 of 1,245 songs", or "12 songs" when they all fit on one page.
export function pageRangeLabel({ page, size, total, unit }: { page: number; size: number; total: number; unit: string }): string {
  const count = `${total.toLocaleString("en-US")} ${unit}${total === 1 ? "" : "s"}`;
  if (total <= size) return count;
  const from = (page - 1) * size + 1;
  return `${from.toLocaleString("en-US")}–${Math.min(total, page * size).toLocaleString("en-US")} of ${count}`;
}
