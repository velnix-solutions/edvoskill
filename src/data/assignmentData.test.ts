import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSubmitAssignment,
  computeSubmissionProgress,
  countWords,
  formatFileSizeLabel,
  MAX_ASSIGNMENT_FILE_BYTES,
  resolveAssignment,
  validateAttachmentFiles,
} from './assignmentData';

test('resolveAssignment returns default SRS assignment ASG-204 and resolves task aliases', () => {
  const defaultAsg = resolveAssignment();
  assert.equal(defaultAsg.id, 'asg-204-srs');
  assert.equal(defaultAsg.code, 'ASG-204');
  assert.equal(defaultAsg.totalMarks, 100);
  assert.equal(defaultAsg.initialAttachments[0]?.name, 'SRS_Draft_v1.pdf');

  const reactAsg = resolveAssignment('react-assignment-03');
  assert.equal(reactAsg.code, 'ASG-303');
});

test('countWords handles empty, whitespace-only, and multi-word responses accurately', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n\t  '), 0);
  assert.equal(
    countWords('Attached is the complete Software Requirements Specification covering functional requirements and core use cases.'),
    14
  );
});

test('validateAttachmentFiles enforces 25 MB size limit and accepted extensions', () => {
  const result = validateAttachmentFiles([
    { name: 'Architecture_Diagrams.pdf', sizeBytes: 3 * 1024 * 1024 },
    { name: 'Oversized_Video.zip', sizeBytes: MAX_ASSIGNMENT_FILE_BYTES + 1024 },
    { name: 'Malicious.exe', sizeBytes: 5120 },
  ]);

  assert.equal(result.validAttachments.length, 1);
  assert.equal(result.validAttachments[0].name, 'Architecture_Diagrams.pdf');
  assert.equal(result.validAttachments[0].extension, 'PDF');
  assert.equal(formatFileSizeLabel(3 * 1024 * 1024), '3.0 MB');
  assert.ok(result.errorMessage?.includes('25 MB'));
  assert.ok(result.errorMessage?.includes('unsupported format'));
});

test('canSubmitAssignment blocks closed deadlines, exhausted attempts, and empty submissions', () => {
  assert.equal(
    canSubmitAssignment({
      viewState: 'deadline-passed',
      attachedFilesCount: 1,
      responseText: 'Summary',
      attemptsRemaining: 2,
    }).allowed,
    false
  );

  assert.equal(
    canSubmitAssignment({
      viewState: 'in-progress',
      attachedFilesCount: 0,
      responseText: '   ',
      attemptsRemaining: 2,
    }).allowed,
    false
  );

  assert.equal(
    canSubmitAssignment({
      viewState: 'in-progress',
      attachedFilesCount: 1,
      responseText: '',
      attemptsRemaining: 1,
    }).allowed,
    true
  );
});

test('computeSubmissionProgress reflects attached files and submission status', () => {
  const summary = computeSubmissionProgress({
    draftSaved: true,
    attachedFilesCount: 2,
    responseText: 'Final notes',
    isSubmitted: false,
  });

  assert.deepEqual(summary, {
    draftSaved: true,
    hasFiles: true,
    filesCount: 2,
    hasWrittenResponse: true,
    isSubmitted: false,
  });
});
