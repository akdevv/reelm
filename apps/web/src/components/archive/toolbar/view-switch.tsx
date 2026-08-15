import { LuLayoutGrid, LuList } from "react-icons/lu";

import { writeView, type View } from "@/components/archive/toolbar/query";
import Tabs from "@/components/ui/tabs";

/** Posters or a list. Remembered, because it is a preference and not a filter. */
export default function ViewSwitch({
  value,
  onChange,
}: {
  value: View;
  onChange: (view: View) => void;
}) {
  return (
    <Tabs
      label="View"
      value={value}
      onChange={(next) => {
        onChange(next);
        writeView(next);
      }}
      options={[
        {
          value: "expanded" as const,
          label: <LuLayoutGrid size={14} strokeWidth={2.2} />,
          title: "Poster view",
        },
        {
          value: "compact" as const,
          label: <LuList size={14} strokeWidth={2.2} />,
          title: "Compact view",
        },
      ]}
    />
  );
}
