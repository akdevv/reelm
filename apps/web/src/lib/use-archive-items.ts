import { useEffect, useRef, useState } from "react";
import type { ItemRow } from "@reelm/shared";

import { api, type ItemQuery } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/** How far ahead of the sentinel the next page is fetched. */
const PREFETCH = "600px";

/**
 * Infinite scroll: pages are appended as the sentinel nears. A new query starts again at
 * page 1.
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

  // Rows stay until their replacement lands, so a re-filter never blanks.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setItems((prev) => (data.page === 1 ? data.items : [...prev, ...data.items]));
  }, [data]);

  // Detaching while a page loads prevents a double fetch. `items.length` is a dep because
  // the sentinel mounts only once there's a list.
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
    /** After a write, start again: rows may have moved or gone. */
    reload: () => {
      setPage(1);
      setReloads((n) => n + 1);
    },
  };
}
