import type { SqlTableInfo } from '../../runners';

// The entity-relationship diagram of a SQL dataset (pure, so it can be tested without a DOM):
// relationships from the declared foreign keys (or, in a database that declares none, guessed
// from column names), and a layered layout: tables that others refer to on the left, the
// tables referring to them to their right.

export interface Relation {
  /** The table with the foreign key ("many" side) and its columns. */
  from: string;
  fromColumns: string[];
  /** The table it refers to ("one" side). */
  to: string;
  toColumns: string[];
  /** Not declared: guessed from the column names. */
  guessed: boolean;
  /** The foreign key may be NULL: a row may have no partner. */
  optional: boolean;
  /** The foreign key is unique: at most one row per partner. */
  oneToOne: boolean;
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Declared foreign keys; when there are none at all, columns like `artist_id` that match another table's key or name. */
export function relationsOf(tables: readonly SqlTableInfo[]): Relation[] {
  const real = tables.filter((t) => t.kind === 'table');
  const byName = new Map(real.map((t) => [t.name, t]));
  const relation = (t: SqlTableInfo, fromColumns: string[], to: string, toColumns: string[], guessed: boolean): Relation => ({
    from: t.name,
    fromColumns,
    to,
    toColumns,
    guessed,
    optional: fromColumns.some((c) => !t.notNull.includes(c)),
    oneToOne: same(t.primaryKey, fromColumns) || t.unique.some((u) => same(u, fromColumns)),
  });
  const declared = real.flatMap((t) => t.foreignKeys.filter((k) => byName.has(k.table)).map((k) => relation(t, k.from, k.table, k.to.map((c, i) => c || byName.get(k.table)!.primaryKey[i] || k.from[i]!), false)));
  if (declared.length) return declared;

  const guessed: Relation[] = [];
  for (const t of real) {
    for (const column of t.columns) {
      const base = /^(.+?)_?id$/i.exec(column)?.[1]?.toLowerCase();
      if (!base || same(t.primaryKey, [column])) continue;
      const target = real.find((o) => o !== t && o.columns.includes(column) && (same(o.primaryKey, [column]) || [base, `${base}s`, `${base}es`].includes(o.name.toLowerCase())));
      if (target) guessed.push(relation(t, [column], target.name, [column], true));
    }
  }
  return guessed;
}

export type KeyMark = 'pk' | 'fk' | 'pkfk' | '';

export interface BoxRow {
  name: string;
  type: string;
  key: KeyMark;
}

export interface Box {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rows: BoxRow[];
}

export interface Edge {
  relation: Relation;
  /** Where the line leaves the referring table (its left side) and reaches the referred one (its right side). */
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export interface Diagram {
  boxes: Box[];
  edges: Edge[];
  width: number;
  height: number;
}

export const METRICS = { header: 28, row: 20, charWidth: 7.2, padding: 10, keyWidth: 26, gapX: 72, gapY: 24, margin: 12 };

/** Tables only (views have no keys); every table in a column by how far it is from the tables it refers to. */
export function layoutDiagram(tables: readonly SqlTableInfo[], relations: readonly Relation[], m = METRICS): Diagram {
  const real = tables.filter((t) => t.kind === 'table');
  const fks = new Map(real.map((t) => [t.name, new Set(relations.filter((r) => r.from === t.name).flatMap((r) => r.fromColumns))]));
  const parents = new Map(real.map((t) => [t.name, relations.filter((r) => r.from === t.name && r.to !== t.name).map((r) => r.to)]));

  // Layer = longest chain of references below the table (cycles are cut where they close).
  const layer = new Map<string, number>();
  const visiting = new Set<string>();
  const depth = (name: string): number => {
    const known = layer.get(name);
    if (known !== undefined) return known;
    if (visiting.has(name)) return 0;
    visiting.add(name);
    const d = Math.max(-1, ...(parents.get(name) ?? []).map(depth)) + 1;
    visiting.delete(name);
    layer.set(name, d);
    return d;
  };
  real.forEach((t) => depth(t.name));
  const connected = new Set(relations.flatMap((r) => [r.from, r.to]));
  const layers: SqlTableInfo[][] = [];
  // Tables without any relationship get a column of their own at the end.
  const loose: SqlTableInfo[] = [];
  for (const t of real) {
    if (relations.length && !connected.has(t.name)) loose.push(t);
    else (layers[layer.get(t.name)!] ??= []).push(t);
  }
  const columns = [...layers.filter(Boolean), ...(loose.length ? [loose] : [])];

  // Within a column, order tables by the position of the tables they connect to (two sweeps).
  const position = new Map<string, number>();
  columns.forEach((col) => col.forEach((t, i) => position.set(t.name, i)));
  for (let sweep = 0; sweep < 2; sweep++) {
    for (const col of columns) {
      const centre = (t: SqlTableInfo) => {
        const linked = relations.filter((r) => r.from === t.name || r.to === t.name).map((r) => position.get(r.from === t.name ? r.to : r.from)!);
        return linked.length ? linked.reduce((a, b) => a + b, 0) / linked.length : position.get(t.name)!;
      };
      col.sort((a, b) => centre(a) - centre(b) || a.name.localeCompare(b.name));
      col.forEach((t, i) => position.set(t.name, i));
    }
  }

  const boxes: Box[] = [];
  let x = m.margin;
  let height = 0;
  for (const col of columns) {
    let y = m.margin;
    const sized = col.map((t) => {
      const pk = new Set(t.primaryKey);
      const rows = t.columns.map((name, i): BoxRow => {
        const isPk = pk.has(name);
        const isFk = fks.get(t.name)?.has(name) ?? false;
        return { name, type: (t.types[i] ?? '').toLowerCase(), key: isPk && isFk ? 'pkfk' : isPk ? 'pk' : isFk ? 'fk' : '' };
      });
      const chars = Math.max(t.name.length, ...rows.map((r) => r.name.length + r.type.length + 2));
      return { t, rows, width: Math.ceil(chars * m.charWidth + m.keyWidth + 2 * m.padding) };
    });
    const width = Math.max(...sized.map((s) => s.width));
    for (const s of sized) {
      const h = m.header + s.rows.length * m.row + 6;
      boxes.push({ name: s.t.name, x, y, width, height: h, rows: s.rows });
      y += h + m.gapY;
    }
    height = Math.max(height, y - m.gapY + m.margin);
    x += width + m.gapX;
  }

  const box = new Map(boxes.map((b) => [b.name, b]));
  const rowY = (b: Box, column: string) => b.y + m.header + Math.max(0, b.rows.findIndex((r) => r.name === column)) * m.row + m.row / 2;
  const edges = relations.flatMap((relation): Edge[] => {
    const from = box.get(relation.from);
    const to = box.get(relation.to);
    if (!from || !to) return [];
    return [{ relation, from: { x: from.x, y: rowY(from, relation.fromColumns[0]!) }, to: { x: to.x + to.width, y: rowY(to, relation.toColumns[0]!) } }];
  });
  return { boxes, edges, width: x - m.gapX + m.margin, height };
}
