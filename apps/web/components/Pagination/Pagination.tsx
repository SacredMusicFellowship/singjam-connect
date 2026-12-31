import { PAGE_SIZES, pageCount, pageWindow, type PageSize } from "@singjam/core";
import Select from "@/components/Select";
import type { PaginationData } from "./Pagination.types";

const STEP = "flex h-11 w-11 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 disabled:text-zinc-300 disabled:hover:bg-transparent sm:w-9 lg:w-11";

const ARROW = {
  first: { label: "First page", path: "M11 4L5 10l6 6M17 4l-6 6 6 6" },
  previous: { label: "Previous page", path: "M13 4l-6 6 6 6" },
  next: { label: "Next page", path: "M7 4l6 6-6 6" },
  last: { label: "Last page", path: "M9 4l6 6-6 6M3 4l6 6-6 6" },
};

const Dots = () => <span aria-hidden="true" className="w-3.5 text-center text-zinc-500">…</span>;

// How many to show on each page, on the left, and the pages, on the right, where a thumb
// reaches Next. Phones get "3 of 7"; wider screens have room for page numbers.
export default function Pagination({ page, size, total, unit, onPage, onSize }: PaginationData & {
  onPage: (page: number) => void;
  onSize: (size: PageSize) => void;
}) {
  const pages = pageCount(total, size);
  const { numbers, before, after } = pageWindow(page, pages);
  if (total <= PAGE_SIZES[0]) return null;

  const step = (arrow: keyof typeof ARROW, to: number, disabled: boolean) => (
    <button type="button" aria-label={ARROW[arrow].label} disabled={disabled} onClick={() => onPage(to)} className={STEP}>
      <svg className="h-[18px] w-[18px]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={ARROW[arrow].path} />
      </svg>
    </button>
  );
  const previous = step("previous", page - 1, page === 1);
  const next = step("next", page + 1, page === pages);
  const sizes = (suffix: string) => (
    <Select aria-label={`${unit[0].toUpperCase()}${unit.slice(1)}s per page`} value={size} onChange={(e) => onSize(Number(e.target.value) as PageSize)}>
      {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}{suffix}</option>)}
    </Select>
  );
  const nav = { "aria-label": `Pages of ${unit}s` };

  return (
    <div className="pt-3">
      <div className="flex min-h-11 items-center justify-between gap-2 sm:hidden">
        {sizes(" per page")}
        {pages > 1 && (
          <nav {...nav} className="flex items-center">
            {previous}
            <span className="min-w-14 text-center text-sm font-medium tabular-nums text-zinc-700"><span className="sr-only">Page </span>{page} of {pages}</span>
            {next}
          </nav>
        )}
      </div>
      <div className="hidden min-h-11 items-center justify-between gap-2 sm:flex">
        <div className="flex items-center gap-2 text-sm text-zinc-600">
          <span aria-hidden="true" className="first-letter:uppercase">{unit}s per page</span>
          {sizes("")}
        </div>
        {pages > 1 && (
          <nav {...nav} className="flex items-center">
            {step("first", 1, page === 1)}
            {previous}
            {before && <Dots />}
            {numbers.map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
                onClick={() => onPage(n)}
                className={`h-11 min-w-10 rounded-full border px-2 text-sm font-medium tabular-nums lg:min-w-11 ${n === page ? "border-amber-400 bg-amber-50 text-amber-800" : "border-transparent text-zinc-700 hover:bg-zinc-100"}`}
              >
                {n}
              </button>
            ))}
            {after && <Dots />}
            {next}
            {step("last", pages, page === pages)}
          </nav>
        )}
      </div>
    </div>
  );
}
