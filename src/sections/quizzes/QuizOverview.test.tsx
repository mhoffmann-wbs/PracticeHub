import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../../i18n';
import type { QuizItem, QuizKey } from '../../content/quiz/model';
import { QuizOverview } from './QuizOverview';

const item: QuizItem = {
  key: 'quiz/demo',
  id: 'demo',
  title: 'Demo',
  courses: ['data-science'],
  topics: [],
  lang: 'en',
  modes: ['self', 'live'],
  shuffleOptions: false,
  timePerQuestion: 30,
  intro: '',
  questions: [
    { id: 'q1', type: 'single', title: 'Which is a DataFrame library?', body: '', points: 1, poll: false, options: [{ id: 'a', text: 'pandas' }, { id: 'b', text: 'requests' }] },
    { id: 'q2', type: 'number', title: 'How much is 6 × 7?', body: '', points: 2 },
  ],
};
const key: QuizKey = { key: 'quiz/demo', questions: { q1: { correct: ['a'], explanation: 'pandas has DataFrames.' }, q2: { answer: 42, tolerance: 0 } } };

describe('QuizOverview', () => {
  it('loads the key when opened and marks the right answers', async () => {
    let loads = 0;
    const { container } = render(<QuizOverview item={item} loadKey={() => (loads++, Promise.resolve(key))} />);
    expect(loads).toBe(0);
    const details = container.querySelector('details')!;
    details.open = true;
    fireEvent(details, new Event('toggle'));
    expect(await screen.findByText('Answer: 42')).toBeTruthy();
    expect(loads).toBe(1);
    expect(screen.getByText('pandas').closest('li')?.hasAttribute('data-correct')).toBe(true);
    expect(screen.getByText('requests').closest('li')?.hasAttribute('data-correct')).toBe(false);
    expect(screen.getByText('pandas has DataFrames.')).toBeTruthy();
  });

  it('shows hidden questions in their place, tagged', async () => {
    const hidden = { id: 'q0', type: 'text' as const, title: 'Only for instructors', body: '', points: 1, position: 1 };
    const { container } = render(<QuizOverview item={{ ...item, hiddenQuestions: [hidden] }} loadKey={() => Promise.resolve(key)} />);
    expect(container.querySelector('summary')?.textContent).toBe('All questions and answers (2) · 1 hidden');
    const details = container.querySelector('details')!;
    details.open = true;
    fireEvent(details, new Event('toggle'));
    await screen.findByText('Answer: 42');
    const titles = [...container.querySelectorAll('ol > li')].map((li) => [li.querySelector('strong')?.textContent, li.hasAttribute('data-hidden')]);
    expect(titles).toEqual([
      ['Which is a DataFrame library?', false],
      ['Only for instructors', true],
      ['How much is 6 × 7?', false],
    ]);
    expect(screen.getByText('Hidden from students')).toBeTruthy();
  });
});
