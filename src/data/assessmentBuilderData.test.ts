import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ASSESSMENT_BUILDER_DRAFT,
  QUESTION_BANK_ITEMS,
  addQuestionToAssessment,
  cloneAssessmentDraft,
  computeAssessmentTotals,
  duplicateQuestionInAssessment,
  importFromQuestionBank,
  moveQuestionInAssessment,
  removeQuestionFromAssessment,
  updateQuestionInAssessment,
  validateAssessmentDraft,
} from './assessmentBuilderData';

test('computeAssessmentTotals calculates seeded 4 questions and 25 total marks accurately', () => {
  const totals = computeAssessmentTotals(INITIAL_ASSESSMENT_BUILDER_DRAFT);
  assert.deepEqual(totals, {
    totalQuestions: 4,
    totalMarks: 25,
  });
});

test('validateAssessmentDraft validates ready drafts and detects missing prompt or empty question sets', () => {
  const seeded = cloneAssessmentDraft();
  const validResult = validateAssessmentDraft(seeded);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.errors.length, 0);

  const emptyDraft = { ...seeded, questions: [] };
  const invalidEmpty = validateAssessmentDraft(emptyDraft);
  assert.equal(invalidEmpty.valid, false);
  assert.equal(invalidEmpty.questionsAndMarksComplete, false);
  assert.ok(invalidEmpty.errors.length > 0);
});

test('question mutations add, duplicate, update, reorder, and remove questions cleanly', () => {
  const base = cloneAssessmentDraft();

  const { draft: addedDraft, addedId } = addQuestionToAssessment(base);
  assert.equal(addedDraft.questions.length, 5);
  assert.equal(addedDraft.questions[4].id, addedId);

  const { draft: dupDraft, duplicatedId } = duplicateQuestionInAssessment(addedDraft, 'ab-q1');
  assert.equal(dupDraft.questions.length, 6);
  assert.ok(duplicatedId);
  assert.match(dupDraft.questions[1].prompt, /\(Copy\)$/);

  const updated = updateQuestionInAssessment(dupDraft, {
    ...dupDraft.questions[4],
    prompt: 'Explain React fiber reconciliation priorities.',
    marks: 15,
  });
  assert.equal(updated.questions[4].marks, 15);

  const moved = moveQuestionInAssessment(updated, 'ab-q1', 'down');
  assert.equal(moved.questions[1].id, 'ab-q1');

  const removed = removeQuestionFromAssessment(moved, addedId);
  assert.equal(removed.questions.some((q) => q.id === addedId), false);
});

test('importFromQuestionBank appends bank item with preserved marks and options', () => {
  const base = cloneAssessmentDraft();
  const { draft: imported, importedId } = importFromQuestionBank(base, QUESTION_BANK_ITEMS[0]);
  assert.equal(imported.questions.length, 5);
  const last = imported.questions[4];
  assert.equal(last.id, importedId);
  assert.equal(last.marks, 5);
  assert.equal(last.options?.length, 3);
});
