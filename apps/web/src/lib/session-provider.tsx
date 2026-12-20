import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { PublicUser } from "@reelm/shared";

import { api, SESSION_LOST } from "@/lib/api";
import { SessionContext } from "@/lib/use-session";

/** The session, read once at boot and shared. */
export default function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    api.auth
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    // An expired cookie shows up as a 401 on whatever call comes first.
    const drop = () => setUser(null);
    window.addEventListener(SESSION_LOST, drop);

    return () => {
      controller.abort();
      window.removeEventListener(SESSION_LOST, drop);
    };
  }, []);

  const signOut = useCallback(async () => {
    // Sign out locally even if the call fails.
    await api.auth.logout().catch(() => {});
    setUser(null);
  }, []);

  return <SessionContext value={{ user, loading, signOut }}>{children}</SessionContext>;
}
