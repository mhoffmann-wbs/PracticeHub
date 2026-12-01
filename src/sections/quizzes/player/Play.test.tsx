import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseQuiz } from '../../../content/quiz/parse';
import { splitQuiz } from '../../../content/quiz/split';
import { SAMPLE } from '../../../test/quizSample';
import { ToastProvider } from '../../../ui/Toast';
import { Play } from './QuizRunner';
import { newAttemptState, type AttemptState, type LoadedQuiz } from './session';

const { item, key } = splitQuiz(parseQuiz(SAMPLE, 'quizzes/x.md').quiz!, 'en');
const quiz: LoadedQuiz = { contentKey: 'timed:test', kind: 'catalog', item, loadKey: async () => key };

describe('timed play', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it('shows the time left and submits what was answered when time runs out', async () => {
    const onSubmit = vi.fn<(state: AttemptState) => Promise<void>>(async () => undefined);
    const confirm = vi.spyOn(window, 'confirm');
    const initial = { ...newAttemptState(item, 'end'), answers: { 'q-71c0': 'x' } };
    render(
      <ToastProvider>
        <Play title="KMeans basics" quiz={quiz} initial={initial} deadline={Date.now() + 90_000} ensureKey={quiz.loadKey} onLeave={() => undefined} onSubmit={onSubmit} />
      </ToastProvider>,
    );
    expect(screen.getByRole('timer')).toHaveTextContent('1:30');

    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(screen.getByRole('timer')).toHaveTextContent('0:30');
    expect(onSubmit).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0].answers).toEqual({ 'q-71c0': 'x' });
    // Unanswered questions don't stop the automatic submission.
    expect(confirm).not.toHaveBeenCalled();
  });
});
