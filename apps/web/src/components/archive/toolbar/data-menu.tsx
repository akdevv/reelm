import { useRef, useState } from "react";
import { LuFileJson, LuFileSpreadsheet, LuUpload } from "react-icons/lu";

import ImportDialog from "@/components/archive/toolbar/import-dialog";
import Menu, { MenuItem, MenuLabel, MenuRule } from "@/components/ui/menu";
import { api } from "@/lib/api";

/**
 * Your archive, in and out. It rode along inside the filter bar for a while, which put
 * "export everything you own" one line away from "sort by year" — related only in that
 * both live at the top of the same page.
 */
export default function DataMenu({ onImported }: { onImported: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  // The dialog owns the run; this only holds the file that starts one.
  const [file, setFile] = useState<File | null>(null);

  return (
    <>
      <Menu
        label="Import and export"
        className="w-56"
        triggerClassName="size-9 lg:size-8 rounded-sm"
      >
        <MenuLabel>Export</MenuLabel>
        <MenuItem
          href={api.data.exportUrl("json")}
          download
          hint="lossless"
          icon={<LuFileJson size={14} strokeWidth={2} />}
        >
          JSON
        </MenuItem>
        <MenuItem
          href={api.data.exportUrl("csv")}
          download
          hint="+ minutes"
          icon={<LuFileSpreadsheet size={14} strokeWidth={2} />}
        >
          CSV
        </MenuItem>

        <MenuRule />

        <MenuLabel>Import</MenuLabel>
        <MenuItem
          disabled={file !== null}
          hint="json · csv"
          icon={<LuUpload size={14} strokeWidth={2} />}
          onClick={() => fileRef.current?.click()}
        >
          Choose a file
        </MenuItem>

        <input
          ref={fileRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          className="hidden"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) setFile(chosen);
          }}
        />
      </Menu>

      <ImportDialog file={file} onClose={() => setFile(null)} onImported={onImported} />
    </>
  );
}
