import { useEffect, useState } from "react";

import { ApiRequestError } from "./api";
import { ARCHIVE_CHANGED } from "./use-import";

interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/** Runs an api call, tracking loading and error. `deps` re-run it, like useEffect. */
export function useApi<T>(
  load: (signal: AbortSignal) => Promise<T>,
  deps: React.DependencyList,
): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true });
  // Bumped when an import writes, so on-screen data reloads.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(ARCHIVE_CHANGED, bump);
    return () => window.removeEventListener(ARCHIVE_CHANGED, bump);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    // Keep `prev.data` so a re-filter dims the old list instead of blanking it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((prev) => ({ ...prev, error: null, loading: true }));

    load(controller.signal)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((cause: unknown) => {
        // A newer run owns the state.
        if (controller.signal.aborted) return;
        const error = cause instanceof ApiRequestError ? cause.message : "something went wrong";
        setState({ data: null, error, loading: false });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return state;
}
