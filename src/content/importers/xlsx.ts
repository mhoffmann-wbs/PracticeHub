import type { Rows } from './mentimeter.ts';

/** Reads every sheet of an .xlsx file as rows of strings. SheetJS is loaded only when needed. */
export async function readWorkbook(data: ArrayBuffer | Uint8Array): Promise<Record<string, Rows>> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(data, { type: 'array' });
  return Object.fromEntries(
    workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name];
      if (!sheet) return [name, []];
      // Some exporters (Mentimeter) declare a too small sheet size, e.g. A1:A396 while data reaches
      // column C; recompute it from the cells actually present.
      const cells = Object.keys(sheet).filter((k) => !k.startsWith('!'));
      if (cells.length) {
        const range = { s: { r: Infinity, c: Infinity }, e: { r: 0, c: 0 } };
        for (const address of cells) {
          const { r, c } = XLSX.utils.decode_cell(address);
          range.s = { r: Math.min(range.s.r, r), c: Math.min(range.s.c, c) };
          range.e = { r: Math.max(range.e.r, r), c: Math.max(range.e.c, c) };
        }
        sheet['!ref'] = XLSX.utils.encode_range(range);
      }
      const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '', raw: false, blankrows: true });
      return [name, rows.map((r) => r.map((c) => String(c)))];
    }),
  );
}
