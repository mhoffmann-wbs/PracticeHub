import { describe, expect, it } from 'vitest';
import type { SqlTableInfo } from '../../runners';
import { layoutDiagram, relationsOf } from './erDiagram';

const table = (name: string, columns: string[], extra: Partial<SqlTableInfo> = {}): SqlTableInfo => ({
  name,
  kind: 'table',
  columns,
  types: columns.map(() => 'INT'),
  rows: 1,
  primaryKey: [],
  notNull: [],
  unique: [],
  foreignKeys: [],
  ...extra,
});

const museum = [
  table('artists', ['artist_id', 'name'], { primaryKey: ['artist_id'], notNull: ['artist_id'] }),
  table('museums', ['museum_id', 'name'], { primaryKey: ['museum_id'], notNull: ['museum_id'] }),
  table('works', ['work_id', 'artist_id', 'museum_id'], {
    primaryKey: ['work_id'],
    notNull: ['work_id', 'artist_id'],
    foreignKeys: [
      { from: ['artist_id'], table: 'artists', to: ['artist_id'] },
      { from: ['museum_id'], table: 'museums', to: ['museum_id'] },
    ],
  }),
  table('image_links', ['work_id', 'url'], { primaryKey: ['work_id'], notNull: ['work_id'], foreignKeys: [{ from: ['work_id'], table: 'works', to: ['work_id'] }] }),
  table('notes', ['text']),
  { ...table('expensive', ['work_id']), kind: 'view' as const },
];

describe('the entity-relationship diagram', () => {
  it('takes the declared foreign keys, with optional and one-to-one ends', () => {
    expect(relationsOf(museum).map((r) => [r.from, r.to, r.optional, r.oneToOne, r.guessed])).toEqual([
      ['works', 'artists', false, false, false],
      ['works', 'museums', true, false, false],
      ['image_links', 'works', false, true, false],
    ]);
  });

  it('guesses relationships from column names when none are declared', () => {
    const csv = [table('orders', ['order_id', 'customer_id']), table('customers', ['customer_id', 'name']), table('orderlines', ['id', 'order_id', 'sku'])];
    expect(relationsOf(csv).map((r) => [r.from, r.fromColumns[0], r.to, r.guessed])).toEqual([
      ['orders', 'customer_id', 'customers', true],
      ['orderlines', 'order_id', 'orders', true],
    ]);
    // A declared key anywhere means nothing is guessed.
    expect(relationsOf(museum).some((r) => r.guessed)).toBe(false);
  });

  it('puts referred-to tables left of the tables referring to them, loose tables last, no views', () => {
    const d = layoutDiagram(museum, relationsOf(museum));
    const x = Object.fromEntries(d.boxes.map((b) => [b.name, b.x]));
    expect(Object.keys(x).sort()).toEqual(['artists', 'image_links', 'museums', 'notes', 'works']);
    expect(x.artists).toBe(x.museums);
    expect(x.works).toBeGreaterThan(x.artists!);
    expect(x.image_links).toBeGreaterThan(x.works!);
    expect(x.notes).toBeGreaterThan(x.image_links!);
    // Lines leave the referring table on its left and reach the referred one on its right.
    const edge = d.edges.find((e) => e.relation.from === 'works' && e.relation.to === 'artists')!;
    const works = d.boxes.find((b) => b.name === 'works')!;
    const artists = d.boxes.find((b) => b.name === 'artists')!;
    expect(edge.from.x).toBe(works.x);
    expect(edge.to.x).toBe(artists.x + artists.width);
    expect(works.rows.map((r) => r.key)).toEqual(['pk', 'fk', 'fk']);
    expect(d.width).toBeGreaterThan(x.notes!);
  });
});
