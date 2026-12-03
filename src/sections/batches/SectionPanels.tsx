import { useEffect, useState } from 'react';
import type { BatchParts } from '../../app/dashboard';
import { useBatchParts } from '../../app/SectionsContext';

/** The cards sections add to a batch's overview (`batchId`) or to a student's page (`uid` too). */
export function SectionPanels({ batchId, uid }: { batchId: string; uid?: string }) {
  const loaders = useBatchParts();
  const [parts, setParts] = useState<BatchParts[]>([]);
  useEffect(() => {
    let alive = true;
    void Promise.all(loaders.map((load) => load())).then((loaded) => {
      if (alive) setParts(loaded);
    });
    return () => {
      alive = false;
    };
  }, [loaders]);
  return (
    <>
      {parts.map((p, i) => {
        if (uid) return p.StudentPanel ? <p.StudentPanel key={i} batchId={batchId} uid={uid} /> : null;
        return p.BatchPanel ? <p.BatchPanel key={i} batchId={batchId} /> : null;
      })}
    </>
  );
}
