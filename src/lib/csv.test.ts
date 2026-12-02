import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';

describe('CSV', () => {
  it('quotes what needs it and guards against formulas', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell(-3)).toBe('-3');
    expect(csvCell(null)).toBe('');
  });

  it('writes semicolons and decimal commas for German Excel', () => {
    expect(toCsv([['Name', 'Score'], ['Ada; Lovelace', 87.5], ['Bob', 40]], ';')).toBe('Name;Score\r\n"Ada; Lovelace";87,5\r\nBob;40');
    expect(toCsv([['Ada, L.', 87.5]], ',')).toBe('"Ada, L.",87.5');
  });
});
