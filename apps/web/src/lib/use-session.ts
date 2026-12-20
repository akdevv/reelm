import { createContext, useContext } from "react";
import type { PublicUser } from "@reelm/shared";

export interface Session {
  user: PublicUser | null;
  /** True until the first session read lands. */
  loading: boolean;
  signOut: () => Promise<void>;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside <SessionProvider>");
  return session;
}
