import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { PublicUser } from "@reelm/shared";

import { api, SESSION_LOST } from "@/lib/api";
import { SessionContext } from "@/lib/use-session";

/**
 * One `/auth/me` at boot, held for the whole app. Every other route already needs a
 * session to answer at all, so asking twice would only tell us what we know.
 */
export default function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    api.auth
      .me(controller.signal)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    // An expired cookie surfaces as a 401 on whatever call happens to be first.
    const drop = () => setUser(null);
    window.addEventListener(SESSION_LOST, drop);

    return () => {
      controller.abort();
      window.removeEventListener(SESSION_LOST, drop);
    };
  }, []);

  const signOut = useCallback(async () => {
    // The row is gone either way; a failed call must not strand you signed in.
    await api.auth.logout().catch(() => {});
    setUser(null);
  }, []);

  return <SessionContext value={{ user, loading, signOut }}>{children}</SessionContext>;
}
