import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { announceUrlChange, subscribeToUrl } from "@/hooks/useUrlParam";
import { parseSongListQuery, songListSearch, type SongListQuery } from "@/lib/songListQuery";

function decoded(path: string) {
  try { return decodeURI(path); } catch { return path; }
}

// A song list's filters, sort and page, read from the address. Cached pages are drawn without
// it (the server never sees the address), so the first render shows page 1 as cached.
// Only the page number adds a step to Back; other changes replace the current one.
export function useSongListQuery(): [SongListQuery, (change: (q: SongListQuery) => SongListQuery, how?: "push" | "replace") => void] {
  const pathname = usePathname();
  // While the browser moves between pages, the address can be another page's.
  const last = useRef("");
  const read = () => {
    if (decoded(window.location.pathname) === decoded(pathname!)) last.current = window.location.search;
    return last.current;
  };
  const search = useSyncExternalStore(subscribeToUrl, read, () => "");
  const query = useMemo(() => parseSongListQuery(search), [search]);

  const update = useCallback((change: (q: SongListQuery) => SongListQuery, how: "push" | "replace" = "replace") => {
    const now = window.location.search;
    const next = songListSearch(change(parseSongListQuery(now)), now) || window.location.pathname;
    if (how === "push") window.history.pushState(null, "", next);
    else window.history.replaceState(null, "", next);
    announceUrlChange();
  }, []);
  return [query, update];
}
