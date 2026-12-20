import { useSyncExternalStore } from "react";

const PHONE = "(width < 40rem)";

const subscribe = (onChange: () => void) => {
  const query = matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** True below Tailwind's `sm`, kept in step as the window resizes. */
export const usePhone = () => useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches);
