import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { folderChanges, readUploads } from './datasetFiles';

const file = (name: string, data: BlobPart) => new File([data], name);

describe('dataset uploads', () => {
  it('reads text files, turns every sheet into a CSV file and refuses binary data', async () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['city', 'temp'], ['Köln', -2.5], ['Bonn, Rhein', 3]]), 'Winter');
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['city'], ['Essen']]), 'Sommer 2024');
    const xlsx = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const upload = await readUploads([file('Weather Data.xlsx', xlsx), file('Notes.CSV', '﻿a,b\r\n1,2\r\n'), file('notes.csv', 'x\n'), file('image.png', 'png'), file('blob.txt', 'a\0b')]);
    expect(upload.files).toEqual([
      { name: 'weather-data-winter.csv', text: 'city,temp\nKöln,-2.5\n"Bonn, Rhein",3\n' },
      { name: 'weather-data-sommer-2024.csv', text: 'city\nEssen\n' },
      { name: 'notes.csv', text: 'a,b\n1,2\n' },
      { name: 'notes-2.csv', text: 'x\n' },
    ]);
    expect(upload.issues).toEqual(['image.png', 'blob.txt']);
  });

  it('deletes data the new dataset.yml no longer names', () => {
    expect(folderChanges('d', 'yml', [{ name: 'b.csv', text: 'b' }], { title: 'D', files: ['a.csv', 'b.csv'] })).toEqual([
      { path: 'content/datasets/d/dataset.yml', content: 'yml' },
      { path: 'content/datasets/d/b.csv', content: 'b' },
      { path: 'content/datasets/d/a.csv', content: null },
    ]);
    expect(folderChanges('d', 'yml', undefined, { title: 'D', dump: 'd.sql' })).toEqual([{ path: 'content/datasets/d/dataset.yml', content: 'yml' }]);
  });
});
