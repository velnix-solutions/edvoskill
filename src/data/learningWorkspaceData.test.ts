import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLearningWorkspace } from './learningWorkspaceData';

test('resolveLearningWorkspace returns default full-stack workspace with consistent lesson IDs', () => {
  const ws = resolveLearningWorkspace('full-stack-web');
  assert.equal(ws.courseId, 'full-stack-web');
  assert.equal(ws.defaultLessonId, 'react-component-architecture');

  const allLessonIds = new Set(ws.modules.flatMap((m) => m.lessons.map((l) => l.id)));
  assert.equal(allLessonIds.size, 8);
  for (const completedId of ws.initialCompletedLessonIds) {
    assert.equal(allLessonIds.has(completedId), true);
  }
});

test('resolveLearningWorkspace dynamically resolves non-default catalog courses', () => {
  const ws = resolveLearningWorkspace('python-data-science');
  assert.equal(ws.courseId, 'python-data-science');
  assert.ok(ws.modules.length > 0);
  const firstLesson = ws.modules[0]?.lessons[0];
  assert.ok(firstLesson);
  assert.equal(ws.defaultLessonId, firstLesson.id);
  assert.ok(firstLesson.durationSeconds > 0);
});
