import { useRef, useState } from "react";
import { LuFileJson, LuFileSpreadsheet, LuUpload } from "react-icons/lu";

import Menu, { MenuItem, MenuLabel, MenuRule } from "@/components/ui/menu";
import { api } from "@/lib/api";

type Report = { ok: boolean; text: string };

/**
 * Your archive, in and out. It rode along inside the filter bar for a while, which put
 * "export everything you own" one line away from "sort by year" — related only in that
 * both live at the top of the same page.
 */
export default function DataMenu({ onImported }: { onImported: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<Report | null>(null);

  const runImport = async (file: File) => {
    setBusy(true);
    setReport(null);
    try {
      const format = file.name.toLowerCase().endsWith(".csv") ? "csv" : "json";
      const { created, updated, skipped } = await api.data.import(await file.text(), format);
      setReport({
        ok: true,
        text: `${created} added, ${updated} updated${skipped.length ? `, ${skipped.length} skipped` : ""}.`,
      });
      if (created || updated) onImported();
    } catch (cause) {
      setReport({ ok: false, text: cause instanceof Error ? cause.message : "Import failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Menu label="Import and export" className="w-56" triggerClassName="size-9 lg:size-8 rounded-sm">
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
        disabled={busy}
        hint="json · csv"
        icon={<LuUpload size={14} strokeWidth={2} />}
        onClick={() => fileRef.current?.click()}
      >
        {busy ? "Importing…" : "Choose a file"}
      </MenuItem>

      <input
        ref={fileRef}
        type="file"
        accept=".json,.csv,application/json,text/csv"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) runImport(file);
        }}
      />

      {report && (
        <p
          role="status"
          className={`mx-1 mt-1.5 rounded-[6px] px-2 py-1.5 text-[11px] leading-relaxed ${
            report.ok ? "bg-raised text-ink-2" : "bg-danger/10 text-danger"
          }`}
        >
          {report.text}
        </p>
      )}
    </Menu>
  );
}
