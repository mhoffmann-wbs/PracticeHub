import type { Section } from '../../app/section';

// Everything tagged with one topic, across content types (#/topic/<topicId>).
export const topicSection: Section = {
  id: 'topic',
  path: 'topic',
  routes: [{ path: ':topicId', lazy: async () => ({ Component: (await import('./TopicPage')).TopicPage }) }],
};
