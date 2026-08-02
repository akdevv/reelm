import { useEffect, useState } from "react";

import { ApiRequestError } from "./api";

export interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/** Runs an api call, tracking loading and error state. `deps` re-runs it, like useEffect. */
export function useApi<T>(
  load: (signal: AbortSignal) => Promise<T>,
  deps: React.DependencyList,
): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true });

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
  }, deps);

  return state;
}
