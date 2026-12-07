import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAssessmentStats,
  formatCountdownMMSS,
  gradeAssessmentAttempt,
  isQuestionAnswered,
  resolveAssessmentQuiz,
} from './assessmentData';

test('resolveAssessmentQuiz returns Database Fundamentals Quiz 01 with 15 questions and 30 marks', () => {
  const quiz = resolveAssessmentQuiz('database-fundamentals-quiz-01');
  assert.equal(quiz.id, 'database-fundamentals-quiz-01');
  assert.equal(quiz.questions.length, 15);
  assert.equal(quiz.defaultQuestionNumber, 4);

  const stats = computeAssessmentStats(quiz, quiz.initialAnswers, quiz.initialFlaggedIds);
  assert.equal(stats.totalQuestions, 15);
  assert.equal(stats.totalMarks, 30);
  assert.equal(stats.answeredCount, 6);
  assert.equal(stats.unansweredCount, 9);
  assert.equal(stats.flaggedCount, 1);
});

test('isQuestionAnswered handles all 5 question formats accurately', () => {
  const quiz = resolveAssessmentQuiz('database-fundamentals-quiz-01');
  const qMcq = quiz.questions.find((q) => q.format === 'mcq')!;
  const qMulti = quiz.questions.find((q) => q.format === 'multi')!;
  const qTf = quiz.questions.find((q) => q.format === 'tf')!;
  const qShort = quiz.questions.find((q) => q.format === 'short')!;
  const qFill = quiz.questions.find((q) => q.format === 'fill')!;

  assert.equal(isQuestionAnswered(qMcq, { kind: 'mcq', selectedOption: 'A' }), true);
  assert.equal(isQuestionAnswered(qMcq, { kind: 'mcq', selectedOption: '' }), false);

  assert.equal(isQuestionAnswered(qMulti, { kind: 'multi', selectedOptions: ['Atomicity'] }), true);
  assert.equal(isQuestionAnswered(qMulti, { kind: 'multi', selectedOptions: [] }), false);

  assert.equal(isQuestionAnswered(qTf, { kind: 'tf', value: false }), true);
  assert.equal(isQuestionAnswered(qTf, { kind: 'tf', value: null }), false);

  assert.equal(isQuestionAnswered(qShort, { kind: 'short', text: 'Removes transitive dependencies' }), true);
  assert.equal(isQuestionAnswered(qShort, { kind: 'short', text: '   ' }), false);

  assert.equal(isQuestionAnswered(qFill, { kind: 'fill', blank1: 'foreign key', blank2: 'primary key' }), true);
  assert.equal(isQuestionAnswered(qFill, { kind: 'fill', blank1: 'foreign key', blank2: '' }), false);
});

test('gradeAssessmentAttempt scores initial pre-answered 6 questions and grades fill/short responses', () => {
  const quiz = resolveAssessmentQuiz('database-fundamentals-quiz-01');
  const summary = gradeAssessmentAttempt(quiz, {
    ...quiz.initialAnswers,
    'db-q10': { kind: 'fill', blank1: ' Foreign Key ', blank2: 'primary key' },
    'db-q8': {
      kind: 'short',
      text: 'Removing transitive dependencies ensures non-key fields avoid update anomalies.',
    },
  });

  // 6 initial questions (12 marks) + q8 (2 marks) + q10 (2 marks) = 16 marks
  assert.equal(summary.earnedMarks, 16);
  assert.equal(summary.totalMarks, 30);
  assert.equal(summary.answeredCount, 8);
  assert.equal(summary.results.find((r) => r.questionId === 'db-q10')?.status, 'correct');
  assert.equal(summary.results.find((r) => r.questionId === 'db-q8')?.status, 'correct');
});

test('formatCountdownMMSS formats seconds with zero-padded MM:SS', () => {
  assert.equal(formatCountdownMMSS(18 * 60 + 42), '18:42');
  assert.equal(formatCountdownMMSS(65), '01:05');
  assert.equal(formatCountdownMMSS(-5), '00:00');
});
