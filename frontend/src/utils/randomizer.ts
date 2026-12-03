import type { MCQQuestion } from '../types';

/** Shuffle an array using Fisher-Yates algorithm */
export const shuffleArray = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Pick n random items from array */
export const pickRandom = <T,>(arr: T[], n: number): T[] => shuffleArray(arr).slice(0, n);

/** Shuffle MCQ options and return updated question with new correct answer index */
export const shuffleOptions = (question: MCQQuestion): MCQQuestion => {
  const indexed = question.opts.map((opt, i) => ({ opt, isCorrect: i === question.ans }));
  const shuffled = shuffleArray(indexed);
  return {
    ...question,
    opts: shuffled.map(x => x.opt),
    ans: shuffled.findIndex(x => x.isCorrect),
  };
};
