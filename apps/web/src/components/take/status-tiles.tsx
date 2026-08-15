import type { Status } from "@reelm/shared";

import { STATUS_ICONS, STATUS_LABELS } from "@/lib/item";
import Tile from "@/components/ui/tile";

/** Where it stands. One tile per answer this kind of title can give. */
export default function StatusTiles({
  value,
  options,
  disabled,
  onChange,
}: {
  value: Status;
  options: Status[];
  disabled?: boolean;
  onChange: (status: Status) => void;
}) {
  return (
    <div role="group" aria-label="Status" className="flex gap-2">
      {options.map((status) => {
        const Icon = STATUS_ICONS[status];
        return (
          <Tile
            key={status}
            on={value === status}
            disabled={disabled}
            onClick={() => onChange(status)}
          >
            <Icon size={14} strokeWidth={2} aria-hidden="true" />
            {STATUS_LABELS[status]}
          </Tile>
        );
      })}
    </div>
  );
}
