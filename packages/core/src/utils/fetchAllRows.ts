// A Supabase select returns at most one page of rows, so any query that needs the
// whole table has to walk it. `page` is handed an inclusive [from, to] range and
// should return the matching rows in a stable order — an unstable order can skip
// or duplicate rows across page boundaries.
export async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error?: any }>,
  pageSize = 1000,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) throw error;
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < pageSize) return rows;
  }
}

// Rows for a list of ids of any length. The ids travel in the request's address, and a few hundred
// make it too long, so they're asked for in batches.
export async function fetchAllRowsFor<T>(
  ids: string[],
  page: (batch: string[], from: number, to: number) => PromiseLike<{ data: T[] | null; error?: any }>,
  batchSize = 100,
): Promise<T[]> {
  const batches = Array.from({ length: Math.ceil(ids.length / batchSize) }, (_, i) => ids.slice(i * batchSize, (i + 1) * batchSize));
  return (await Promise.all(batches.map((batch) => fetchAllRows<T>((from, to) => page(batch, from, to))))).flat();
}

// One query's data, or its error thrown. Pages stay cached until their content changes, so a
// failed read has to fail the render: ignoring the error would cache a page with a part missing.
export function dataOrThrow<T>({ data, error }: { data: T | null; error?: any }): T | null {
  if (error) throw error;
  return data;
}
