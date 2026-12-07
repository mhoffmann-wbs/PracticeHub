import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseQuiz } from '../../../content/quiz/parse';
import { splitQuiz } from '../../../content/quiz/split';
import { SAMPLE } from '../../../test/quizSample';
import { ToastProvider } from '../../../ui/Toast';
import { Play, QuizRunner } from './QuizRunner';
import { newAttemptState, saveAttemptState, savedAttempt, type AttemptState, type LoadedQuiz } from './session';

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

describe('discarding an attempt', () => {
  beforeEach(() => localStorage.clear());

  it('drops the saved attempt after asking, and tells the page', async () => {
    saveAttemptState(quiz, { ...newAttemptState(item, 'each'), answers: { 'q-71c0': 'x' } });
    const onDiscard = vi.fn();
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<QuizRunner quiz={quiz} onSubmit={() => undefined} onDiscard={onDiscard} />);

    // Cancelled: nothing changes.
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Discard attempt' })));
    expect(onDiscard).not.toHaveBeenCalled();
    expect(savedAttempt(quiz.contentKey)).toBeDefined();

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Discard attempt' })));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(savedAttempt(quiz.contentKey)).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Discard attempt' })).toBeNull();
  });
});
