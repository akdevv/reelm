/** D1 binds at most 100 variables per statement, so a wide multi-row insert has to split. */
export function chunked<T>(rows: T[], columns: number) {
  const size = Math.max(1, Math.floor(100 / columns));
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}
