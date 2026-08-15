import { useEffect, useRef, useState } from "react";
import type { ItemRow } from "@reelm/shared";

import { api, type ItemQuery } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/** How far ahead of the sentinel the next page is fetched, so the grid never visibly runs out. */
const PREFETCH = "600px";

/**
 * One page at a time from the API, appended into a single list as the sentinel is
 * approached. Attach `sentinel` below the last row; a new query rewinds to page 1.
 */
export function useArchiveItems(query: ItemQuery) {
  const [items, setItems] = useState<ItemRow[]>([]);
  const [page, setPage] = useState(1);
  const [reloads, setReloads] = useState(0);
  const sentinel = useRef<HTMLDivElement>(null);

  const key = JSON.stringify(query);
  const [prevKey, setPrevKey] = useState(key);
  if (key !== prevKey) {
    setPrevKey(key);
    setPage(1);
  }

  const { data, error, loading } = useApi(
    (signal) => api.items.list({ ...query, page }, signal),
    [key, page, reloads],
  );

  // Rows already on screen stay until their replacement lands, so a re-filter never blanks.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setItems((prev) => (data.page === 1 ? data.items : [...prev, ...data.items]));
  }, [data]);

  // Detaching while a page is in flight is what stops a double fetch; `items.length`
  // is a dep because the sentinel only mounts once there is a list to put it under.
  useEffect(() => {
    const node = sentinel.current;
    if (!node || loading || !data?.hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setPage(data.page + 1),
      { rootMargin: PREFETCH },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, data, items.length]);

  return {
    items,
    total: data?.total ?? items.length,
    error,
    loading,
    sentinel,
    /** After a write: rewind, since it can reorder or drop rows anywhere in what is loaded. */
    reload: () => {
      setPage(1);
      setReloads((n) => n + 1);
    },
  };
}
