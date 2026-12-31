import { describe, expect, it } from "vitest";
import { songFilterOptions } from "./catalog";

describe("the filters an assistant is offered", () => {
  it("include every tag with songs, past the 1,000 rows one request can return", async () => {
    const tags = Array.from({ length: 1001 }, (_, i) => ({ id: `t${i}`, name: `Theme ${i}`, type: "theme" }));
    const paged = (rows: unknown[]) => {
      const q: any = {
        select: () => q, order: () => q,
        range: async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null }),
        then: (resolve: (v: unknown) => void) => resolve({ data: rows.slice(0, 1000), error: null }),
      };
      return q;
    };
    const db: any = {
      from: (table: string) => paged(table === "tags" ? tags : []),
      rpc: () => paged(tags.map((t) => ({ tag_id: t.id, songs: 1 }))),
    };
    expect((await songFilterOptions(db) as any).themes).toHaveLength(1001);
  });
});
