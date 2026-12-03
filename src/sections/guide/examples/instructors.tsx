import { useState, type ComponentType } from 'react';
import type { Report } from '../../../data/reportModel';
import { Legend } from '../../batches/dashboard/Overview';
import { WeakList } from '../../batches/dashboard/StudentPage';
import { ReportMeta } from '../../reports/parts';
import { useDemo } from './demo';

// Examples of instructors' views: the dashboard's parts and a report.

function WeakTopics() {
  const demo = useDemo();
  const names: Record<string, string> = { sql: 'SQL', joins: 'Joins', clustering: demo.l({ en: 'Clustering', de: 'Clustering' }) };
  return (
    <WeakList
      topics={[
        { topic: 'joins', correctness: 42, completion: 60, samples: 12 },
        { topic: 'clustering', correctness: 58, completion: 35, samples: 7 },
        { topic: 'sql', correctness: 81, completion: 90, samples: 30 },
      ]}
      name={(id) => names[id] ?? id}
    />
  );
}

function DashboardLegend() {
  return <Legend score />;
}

function ReportExample() {
  const demo = useDemo();
  const [now] = useState(() => Date.now());
  const report: Report = {
    id: 'demo',
    contentKey: demo.item.key,
    itemId: 'q-g06',
    excerpt: demo.question(6).title,
    category: 'unclear',
    message: demo.l({ en: 'Why is it 1 and not 2? An explanation would help.', de: 'Warum 1 und nicht 2? Eine Erklärung wäre hilfreich.' }),
    version: '',
    uid: 'student',
    displayName: 'Aylin',
    createdAt: now - 2 * 3_600_000,
    status: 'open',
    reply: null,
    pull: 42,
    updatedAt: null,
  };
  return <ReportMeta report={report} />;
}

export const examples: Record<string, ComponentType> = {
  'weak-topics': WeakTopics,
  'dashboard-legend': DashboardLegend,
  report: ReportExample,
};
