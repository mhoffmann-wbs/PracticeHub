import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { QuizItem } from '../../content/quiz/model';
import { Markdown, MarkdownImages } from '../../ui/Markdown';
import { quizImages, quizImageUrl } from './images';
import { InlineMarkdown } from './player/inputs';

const item = { id: 'joins', images: ['venn.png'] } as QuizItem;

describe('quiz images', () => {
  it("resolves a quiz's own images and leaves other paths alone", () => {
    const resolve = quizImages(item)!;
    expect(resolve('images/venn.png')).toBe(quizImageUrl('joins', 'venn.png'));
    expect(resolve('./images/venn.png')).toBe(quizImageUrl('joins', 'venn.png'));
    expect(resolve('images/other.png')).toBeUndefined();
    expect(quizImages(item)).toBe(resolve);
    expect(quizImages({ ...item, images: undefined })).toBeUndefined();
  });

  it('shows them in all Markdown inside the provider: text, options, explanations', () => {
    render(
      <MarkdownImages.Provider value={quizImages(item)}>
        <Markdown source="![Venn](images/venn.png)" />
        <InlineMarkdown text="LEFT JOIN ![Option](images/venn.png)" />
        <Markdown source="![Own](images/x.png)" images={(src) => `/own/${src}`} />
      </MarkdownImages.Provider>,
    );
    expect(screen.getByRole('img', { name: 'Venn' })).toHaveAttribute('src', quizImageUrl('joins', 'venn.png'));
    expect(screen.getByRole('img', { name: 'Option' })).toHaveAttribute('src', quizImageUrl('joins', 'venn.png'));
    // An explicit resolver wins.
    expect(screen.getByRole('img', { name: 'Own' })).toHaveAttribute('src', '/own/images/x.png');
  });
});
