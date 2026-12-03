/** A Mentimeter results export (.xlsx) or a quiz file (.md) as quiz source; throws when it isn't one. */
export async function quizFromFile(file: File): Promise<{ source: string; warnings: string[] }> {
  if (file.name.toLowerCase().endsWith('.md')) return { source: await file.text(), warnings: [] };
  // Loaded only here: SheetJS is large.
  const [{ readWorkbook }, { importMentimeter }, { serializeQuiz }] = await Promise.all([
    import('../../content/importers/xlsx'),
    import('../../content/importers/mentimeter'),
    import('../../content/quiz/serialize'),
  ]);
  const title = file.name.replace(/\.xlsx$/i, '').replace(/[_-]+/g, ' ').trim();
  const { quiz, warnings } = importMentimeter(await readWorkbook(await file.arrayBuffer()), { title, stripHints: true });
  if (!quiz.questions.length) throw new Error(warnings[0] ?? 'empty');
  return { source: serializeQuiz(quiz), warnings };
}
