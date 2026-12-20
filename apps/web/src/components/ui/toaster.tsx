import { LuCircleCheck, LuTriangleAlert } from "react-icons/lu";
import { Toaster as Sonner } from "sonner";

import { usePhone } from "@/lib/use-phone";

/** Top centre on phones (the tab bar owns the bottom), bottom right on desktop. */
export default function Toaster() {
  const phone = usePhone();
  return (
    <Sonner
      position={phone ? "top-center" : "bottom-right"}
      offset={24}
      mobileOffset={{ top: "max(12px, env(safe-area-inset-top))", left: 12, right: 12 }}
      gap={8}
      icons={{
        success: <LuCircleCheck size={16} strokeWidth={2.2} className="text-accent-text" />,
        error: <LuTriangleAlert size={16} strokeWidth={2.2} className="text-danger" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-md border border-line bg-surface/90 px-4 py-3 text-[13.5px] text-ink shadow-[0_1px_0_rgb(255_255_255/0.05)_inset,0_12px_32px_-12px_rgb(0_0_0/0.5)] backdrop-blur-xl sm:w-[356px] light:shadow-[0_12px_32px_-14px_rgb(0_0_0/0.25)]",
          icon: "flex flex-none",
          content: "flex min-w-0 flex-col gap-0.5",
          title: "font-medium",
          description: "text-[12.5px] text-ink-2",
        },
      }}
    />
  );
}
