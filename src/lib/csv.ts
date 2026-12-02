import { z } from 'zod';
import { readStored, writeStored } from './storage';

// CSV exports that open correctly in Excel and Google Sheets: UTF-8 with a BOM (Excel otherwise
// guesses the encoding), CRLF line ends, and a choice of separator. German Excel expects
// semicolons and decimal commas; everything else commas and decimal points.

export type CsvSeparator = ',' | ';';
export type CsvCell = string | number | null | undefined;

const separatorSchema = z.enum([',', ';']);
const KEY = 'csvSeparator';

/** The separator the user chose last, else the one their language's Excel expects. */
export const preferredSeparator = (language: string): CsvSeparator => readStored(KEY, separatorSchema) ?? (language.startsWith('de') ? ';' : ',');
export const rememberSeparator = (separator: CsvSeparator) => writeStored(KEY, separator);

/** One cell: quoted when needed, guarded against spreadsheet formulas, numbers in the separator's style. */
export function csvCell(value: CsvCell, separator: CsvSeparator = ','): string {
  if (value === null || value === undefined) return '';
  let text = typeof value === 'number' ? (separator === ';' ? String(value).replace('.', ',') : String(value)) : value;
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return text.includes(separator) || /["\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const toCsv = (rows: readonly (readonly CsvCell[])[], separator: CsvSeparator = ',') => rows.map((cells) => cells.map((c) => csvCell(c, separator)).join(separator)).join('\r\n');

/** Saves the rows as a .csv file. */
export function downloadCsv(fileName: string, rows: readonly (readonly CsvCell[])[], separator: CsvSeparator = ',') {
  const url = URL.createObjectURL(new Blob(['﻿', toCsv(rows, separator)], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}
