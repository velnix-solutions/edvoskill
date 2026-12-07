import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_AI_CONVERSATIONS,
  deriveConversationTitle,
  filterConversations,
  formatMessagePlainText,
  groupConversationsByBucket,
  parseAiReplyToBlocks,
} from './aiAssistantData';

test('filterConversations matches conversation titles and message contents case-insensitively', () => {
  const all = filterConversations(INITIAL_AI_CONVERSATIONS, '');
  assert.equal(all.length, INITIAL_AI_CONVERSATIONS.length);

  const python = filterConversations(INITIAL_AI_CONVERSATIONS, 'python');
  assert.equal(python.length, 1);
  assert.equal(python[0].id, 'conv-python-fns');

  const atomic = filterConversations(INITIAL_AI_CONVERSATIONS, 'atomic values');
  assert.equal(atomic.length, 1);
  assert.equal(atomic[0].id, 'conv-db-norm');

  const none = filterConversations(INITIAL_AI_CONVERSATIONS, 'quantum teleportation');
  assert.equal(none.length, 0);
});

test('groupConversationsByBucket preserves Today, Yesterday, Previous 7 Days order and skips empty buckets', () => {
  const groups = groupConversationsByBucket(INITIAL_AI_CONVERSATIONS);
  assert.deepEqual(
    groups.map((g) => g.bucket),
    ['Today', 'Yesterday', 'Previous 7 Days']
  );
  assert.equal(groups[0].items.length, 2);
  assert.equal(groups[1].items.length, 2);
  assert.equal(groups[2].items.length, 1);

  const onlyToday = groupConversationsByBucket(INITIAL_AI_CONVERSATIONS.slice(0, 1));
  assert.deepEqual(
    onlyToday.map((g) => g.bucket),
    ['Today']
  );
});

test('parseAiReplyToBlocks parses headings, ordered lists, tables, and paragraphs safely', () => {
  const markdown = [
    'Database normalization removes duplicate attributes.',
    '',
    '### Core Normal Forms',
    '1. **First Normal Form (1NF):** Atomic columns only.',
    '2. **Second Normal Form (2NF):** Full primary key dependency.',
    '',
    '| Table | Columns |',
    '| --- | --- |',
    '| Students | student_id, email |',
  ].join('\n');

  const blocks = parseAiReplyToBlocks(markdown);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[1].type, 'heading');
  assert.equal(blocks[2].type, 'ordered-list');
  if (blocks[2].type === 'ordered-list') {
    assert.equal(blocks[2].items[0].lead, 'First Normal Form (1NF):');
    assert.equal(blocks[2].items[0].text, 'Atomic columns only.');
  }
  assert.equal(blocks[3].type, 'table');
  if (blocks[3].type === 'table') {
    assert.deepEqual(blocks[3].headers, ['Table', 'Columns']);
    assert.deepEqual(blocks[3].rows[0], ['Students', 'student_id, email']);
  }
});

test('deriveConversationTitle and formatMessagePlainText produce concise readable strings', () => {
  assert.equal(deriveConversationTitle('   '), 'New Study Session');
  assert.equal(deriveConversationTitle('Short query'), 'Short query');
  const truncated = deriveConversationTitle(
    'Explain how foreign keys prevent orphan enrollment records in PostgreSQL'
  );
  assert.ok(truncated.endsWith('...'));
  assert.ok(truncated.length <= 44);

  const plain = formatMessagePlainText(INITIAL_AI_CONVERSATIONS[0].messages[1].blocks);
  assert.ok(plain.includes('Core Normal Forms'));
  assert.ok(plain.includes('First Normal Form (1NF):'));
});
