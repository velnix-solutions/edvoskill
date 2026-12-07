import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAssessmentToDraft,
  addLessonToModule,
  addModuleToDraft,
  addResourceToDraft,
  computeBuilderReadiness,
  createDefaultCourseDraft,
  moveModuleInDraft,
  removeLessonFromModule,
  updateLessonInDraft,
} from './courseBuilderData';

test('createDefaultCourseDraft loads TypeScript System Design preset and unknown IDs cleanly', () => {
  const preset = createDefaultCourseDraft('inst-ts-system-design');
  assert.equal(preset.title, 'TypeScript System Design');
  assert.equal(preset.modules.length, 2);
  assert.equal(preset.status, 'Draft');

  const custom = createDefaultCourseDraft('inst-custom-99', {
    title: 'Distributed Systems Lab',
    category: 'Cloud Computing',
  });
  assert.equal(custom.id, 'inst-custom-99');
  assert.equal(custom.title, 'Distributed Systems Lab');
  assert.equal(custom.modules.length, 1);
});

test('computeBuilderReadiness evaluates required fields, curriculum, and paid pricing validity', () => {
  const draft = createDefaultCourseDraft('inst-ts-system-design');
  const ready = computeBuilderReadiness(draft);
  assert.equal(ready.canPublish, true);
  assert.equal(ready.totalLessons, 3);
  assert.equal(ready.completedCount, 4);
  assert.equal(ready.percent, 100);

  const emptyDraft = { ...draft, modules: [] };
  const notReady = computeBuilderReadiness(emptyDraft);
  assert.equal(notReady.canPublish, false);
  assert.equal(notReady.totalLessons, 0);

  const invalidPaid = { ...draft, enrollmentType: 'paid' as const, priceUsd: 0 };
  assert.equal(computeBuilderReadiness(invalidPaid).canPublish, false);
});

test('curriculum mutations add, reorder, update, and remove modules and lessons cleanly', () => {
  let draft = createDefaultCourseDraft('inst-ts-system-design');
  draft = addModuleToDraft(draft, 'Monorepo Scaling');
  assert.equal(draft.modules.length, 3);
  const thirdId = draft.modules[2].id;

  draft = moveModuleInDraft(draft, thirdId, 'up');
  assert.equal(draft.modules[1].id, thirdId);

  draft = addLessonToModule(draft, thirdId, {
    title: 'Workspace Project References',
    kind: 'lab',
    durationLabel: '20m',
  });
  assert.equal(draft.modules[1].lessons.length, 1);
  const lessonId = draft.modules[1].lessons[0].id;

  draft = updateLessonInDraft(draft, thirdId, lessonId, {
    title: 'TSConfig Project References',
    freePreview: true,
  });
  assert.equal(draft.modules[1].lessons[0].title, 'TSConfig Project References');
  assert.equal(draft.modules[1].lessons[0].freePreview, true);

  draft = removeLessonFromModule(draft, thirdId, lessonId);
  assert.equal(draft.modules[1].lessons.length, 0);
});

test('addResourceToDraft and addAssessmentToDraft append valid items cleanly', () => {
  let draft = createDefaultCourseDraft('inst-ts-system-design');
  draft = addResourceToDraft(draft, {
    name: 'Strict_Mode_Guide.pdf',
    metaLabel: 'PDF Document · 840 KB',
    moduleLabel: 'Module 01',
    statusLabel: 'Uploaded',
  });
  assert.equal(draft.resources.length, 3);

  draft = addAssessmentToDraft(draft, {
    title: 'Architecture Capstone',
    kind: 'Assignment',
    moduleLabel: 'Module 02',
    marks: 50,
    targetRoute: '/assignments',
  });
  assert.equal(draft.assessments.length, 2);
});
