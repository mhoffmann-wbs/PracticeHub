import { Network } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SqlTableInfo } from '../../runners';
import { Button } from '../../ui/Button';
import { layoutDiagram, METRICS, relationsOf, type Relation } from './erDiagram';
import styles from './SchemaDiagram.module.css';

/** A crow's-foot end at `x, y`; `out` is the direction away from the table (-1 left, 1 right). */
function End({ x, y, out, many, optional }: { x: number; y: number; out: 1 | -1; many: boolean; optional: boolean }) {
  const at = (d: number) => x + out * d;
  return (
    <g className={styles.end}>
      {many ? (
        <>
          <line x1={at(12)} y1={y} x2={x} y2={y - 6} />
          <line x1={at(12)} y1={y} x2={x} y2={y + 6} />
        </>
      ) : (
        <line x1={at(6)} y1={y - 6} x2={at(6)} y2={y + 6} />
      )}
      {optional ? <circle cx={at(18)} cy={y} r={4} /> : <line x1={at(14)} y1={y - 6} x2={at(14)} y2={y + 6} />}
    </g>
  );
}

const describe = (r: Relation) => `${r.from}.${r.fromColumns.join(', ')} → ${r.to}.${r.toColumns.join(', ')}`;

/** The dataset's tables with their keys and how they refer to each other (crow's-foot notation). */
export function SchemaDiagram({ tables }: { tables: readonly SqlTableInfo[] }) {
  const { t } = useTranslation();
  const relations = useMemo(() => relationsOf(tables), [tables]);
  const diagram = useMemo(() => layoutDiagram(tables, relations), [tables, relations]);
  const guessed = relations.some((r) => r.guessed);
  const m = METRICS;
  if (!diagram.boxes.length) return null;

  return (
    <figure className={styles.figure}>
      <div className={styles.scroll}>
        <svg
          className={styles.svg}
          // Shrinks to fit the page down to 70 % (still readable), then scrolls sideways.
          style={{ maxWidth: diagram.width, minWidth: Math.round(diagram.width * 0.7) }}
          viewBox={`0 0 ${diagram.width} ${diagram.height}`}
          role="img"
          aria-label={t('warmup.diagram.label', { tables: diagram.boxes.length, count: relations.length })}
        >
          {diagram.edges.map((e, i) => {
            const bend = Math.max(36, Math.abs(e.from.x - e.to.x) / 2);
            return (
              <g key={i} className={e.relation.guessed ? styles.guessed : undefined}>
                <path className={styles.edge} d={`M ${e.from.x} ${e.from.y} C ${e.from.x - bend} ${e.from.y}, ${e.to.x + bend} ${e.to.y}, ${e.to.x} ${e.to.y}`} />
                {/* Many rows (or at most one) of the referring table; one partner, or none when the key may be empty. */}
                <End x={e.from.x} y={e.from.y} out={-1} many={!e.relation.oneToOne} optional />
                <End x={e.to.x} y={e.to.y} out={1} many={false} optional={e.relation.optional} />
              </g>
            );
          })}
          {diagram.boxes.map((b) => (
            <g key={b.name} className={styles.box}>
              <rect x={b.x} y={b.y} width={b.width} height={b.height} rx={6} className={styles.frame} />
              <path d={`M ${b.x} ${b.y + m.header} H ${b.x + b.width}`} className={styles.rule} />
              <text x={b.x + m.padding} y={b.y + m.header / 2} className={styles.title} dominantBaseline="central">
                {b.name}
              </text>
              {b.rows.map((r, i) => {
                const y = b.y + m.header + i * m.row + m.row / 2 + 3;
                return (
                  <g key={r.name}>
                    {r.key && (
                      <text x={b.x + m.padding} y={y} className={styles.key} dominantBaseline="central">
                        {r.key === 'pkfk' ? 'PF' : r.key.toUpperCase()}
                      </text>
                    )}
                    <text x={b.x + m.padding + m.keyWidth} y={y} className={r.key.startsWith('pk') ? styles.pkColumn : styles.column} dominantBaseline="central">
                      {r.name}
                    </text>
                    <text x={b.x + b.width - m.padding} y={y} className={styles.type} textAnchor="end" dominantBaseline="central">
                      {r.type}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>
      <figcaption className={styles.caption}>
        <p>{relations.length ? (guessed ? t('warmup.diagram.guessed') : t('warmup.diagram.legend')) : t('warmup.diagram.none')}</p>
        {relations.length > 0 && (
          <ul className={styles.relations}>
            {relations.map((r) => (
              <li key={describe(r)}>
                <code>{describe(r)}</code> {r.oneToOne ? t('warmup.diagram.oneToOne') : t('warmup.diagram.manyToOne')}
                {r.optional && ` ${t('warmup.diagram.optional')}`}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}

/** "Show diagram" / "Hide diagram" with the diagram below it (only for databases with tables). */
export function SchemaDiagramToggle({ tables }: { tables: readonly SqlTableInfo[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!tables.some((tb) => tb.kind === 'table')) return null;
  return (
    <div>
      <Button size="s" icon={<Network size={16} />} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t('warmup.diagram.hide') : t('warmup.diagram.show')}
      </Button>
      {open && <SchemaDiagram tables={tables} />}
    </div>
  );
}
