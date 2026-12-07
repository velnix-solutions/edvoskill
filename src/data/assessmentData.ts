import {
  AssessmentAnswerValue,
  AssessmentGradingSummary,
  AssessmentQuestion,
  AssessmentQuestionResult,
  AssessmentQuiz,
  AssessmentStats,
} from '../types/edvoskill';

export const ASSESSMENT_QUIZZES: Record<string, AssessmentQuiz> = {
  'database-fundamentals-quiz-01': {
    id: 'database-fundamentals-quiz-01',
    courseId: 'database-design-postgres',
    courseTitle: 'Introduction to Database Systems',
    title: 'Database Fundamentals — Quiz 01',
    timeLimitMinutes: 25,
    initialRemainingSeconds: 18 * 60 + 42, // 18:42 realistic mid-attempt default
    attemptLabel: '1 of 2',
    defaultQuestionNumber: 4,
    rules: [
      'You may navigate freely between questions and flag items for review before submitting.',
      'Answers are saved automatically and synchronized with the server.',
      'Multiple-choice, multiple-select, true/false, and fill-in-the-blank items are graded immediately upon submission.',
    ],
    initialFlaggedIds: ['db-q7'],
    initialAnswers: {
      'db-q1': { kind: 'mcq', selectedOption: 'B' },
      'db-q2': { kind: 'tf', value: true },
      'db-q3': { kind: 'multi', selectedOptions: ['Atomicity', 'Isolation'] },
      'db-q4': { kind: 'mcq', selectedOption: 'A' },
      'db-q5': {
        kind: 'multi',
        selectedOptions: [
          'Uniquely identifies each row in a table',
          'Cannot contain NULL values',
        ],
      },
      'db-q6': { kind: 'tf', value: true },
    },
    questions: [
      {
        id: 'db-q1',
        number: 1,
        format: 'mcq',
        marks: 2,
        prompt: 'Which relational constraint ensures that every foreign key value matches an existing primary key in the referenced table?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. Entity Integrity' },
          { key: 'B', label: 'B. Referential Integrity' },
          { key: 'C', label: 'C. Domain Partitioning' },
          { key: 'D', label: 'D. Cardinality Binding' },
        ],
        correctOption: 'B',
        explanation: 'Referential integrity prevents orphan child records by requiring foreign key values to match a parent primary key or remain NULL.',
      },
      {
        id: 'db-q2',
        number: 2,
        format: 'tf',
        marks: 2,
        prompt: 'In First Normal Form (1NF), every column must hold atomic (indivisible) values rather than repeating groups or arrays.',
        instruction: 'Select True or False.',
        correctBoolean: true,
        explanation: '1NF eliminates multi-valued attributes and nested repeating groups so each cell holds a single atomic value.',
      },
      {
        id: 'db-q3',
        number: 3,
        format: 'multi',
        marks: 2,
        prompt: 'Which of the following belong to the ACID transaction properties in relational databases?',
        instruction: 'Select all that apply.',
        multiOptions: ['Atomicity', 'Elasticity', 'Isolation', 'Sharding'],
        correctMultiOptions: ['Atomicity', 'Isolation'],
        explanation: 'ACID stands for Atomicity, Consistency, Isolation, and Durability.',
      },
      {
        id: 'db-q4',
        number: 4,
        format: 'mcq',
        marks: 2,
        prompt: 'Which of the following database concepts helps reduce data redundancy?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. Database Normalization' },
          { key: 'B', label: 'B. Data Duplication' },
          { key: 'C', label: 'C. File Fragmentation' },
          { key: 'D', label: 'D. Denormalization' },
        ],
        correctOption: 'A',
        explanation: 'Normalization organizes tables and relationships to eliminate redundant storage and update anomalies.',
      },
      {
        id: 'db-q5',
        number: 5,
        format: 'multi',
        marks: 2,
        prompt: 'Which of the following are valid properties of a Primary Key?',
        instruction: 'Select all that apply.',
        multiOptions: [
          'Uniquely identifies each row in a table',
          'Cannot contain NULL values',
          'Must always be an integer data type',
        ],
        correctMultiOptions: [
          'Uniquely identifies each row in a table',
          'Cannot contain NULL values',
        ],
        explanation: 'A primary key must be unique and non-NULL, but it may use UUIDs, strings, or composite columns—not strictly integers.',
      },
      {
        id: 'db-q6',
        number: 6,
        format: 'tf',
        marks: 2,
        prompt: 'A table in Third Normal Form (3NF) must already satisfy Second Normal Form (2NF).',
        instruction: 'Select True or False.',
        correctBoolean: true,
        explanation: 'Normal forms are progressive: 3NF requires 2NF plus the removal of transitive dependencies.',
      },
      {
        id: 'db-q7',
        number: 7,
        format: 'mcq',
        marks: 2,
        prompt: 'Which index structure is the default choice in PostgreSQL for equality and range queries on ordered data?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. B-Tree Index' },
          { key: 'B', label: 'B. Hash Ring Buffer' },
          { key: 'C', label: 'C. Bitmap Heap File' },
          { key: 'D', label: 'D. Unsorted Append Log' },
        ],
        correctOption: 'A',
        explanation: 'B-Tree indexes keep keys sorted in balanced pages, supporting fast lookups, BETWEEN ranges, and ORDER BY scans.',
      },
      {
        id: 'db-q8',
        number: 8,
        format: 'short',
        marks: 2,
        prompt: 'Explain why transitive dependencies are removed when normalizing a table to 3NF.',
        instruction: 'Maximum 300 characters.',
        maxChars: 300,
        placeholder: 'Type your concise explanation here...',
        expectedKeywords: ['non-key', 'anomal', 'update', 'depend', 'redundan', 'primary'],
        explanation: 'Removing transitive dependencies ensures non-key columns depend directly on the primary key, preventing update, insert, and delete anomalies.',
      },
      {
        id: 'db-q9',
        number: 9,
        format: 'mcq',
        marks: 2,
        prompt: 'Which SQL clause filters grouped aggregate rows after GROUP BY has been evaluated?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. WHERE' },
          { key: 'B', label: 'B. HAVING' },
          { key: 'C', label: 'C. DISTINCT' },
          { key: 'D', label: 'D. ORDER BY' },
        ],
        correctOption: 'B',
        explanation: 'WHERE filters individual rows before grouping, whereas HAVING filters groups produced by GROUP BY.',
      },
      {
        id: 'db-q10',
        number: 10,
        format: 'fill',
        marks: 2,
        prompt: 'Complete the relational database statement below:',
        fillBefore: 'A',
        fillMiddle: 'establishes a link between two tables by referencing the',
        fillAfter: 'of another table.',
        blank1Placeholder: 'key type',
        blank2Placeholder: 'target key',
        correctBlanks: ['foreign key', 'primary key'],
        explanation: 'A foreign key in a child table references the primary key (or unique key) of a parent table.',
      },
      {
        id: 'db-q11',
        number: 11,
        format: 'tf',
        marks: 2,
        prompt: 'An INNER JOIN returns all rows from the left table even when there is no matching row in the right table.',
        instruction: 'Select True or False.',
        correctBoolean: false,
        explanation: 'INNER JOIN returns only matching rows across both tables; LEFT JOIN preserves unmatched rows from the left table.',
      },
      {
        id: 'db-q12',
        number: 12,
        format: 'mcq',
        marks: 2,
        prompt: 'What does a database transaction ROLLBACK command do when an error occurs mid-transaction?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. Commits partial writes and logs a warning' },
          { key: 'B', label: 'B. Reverts all uncommitted changes made in the transaction' },
          { key: 'C', label: 'C. Drops all indexes on the affected table' },
          { key: 'D', label: 'D. Converts the table to read-only mode' },
        ],
        correctOption: 'B',
        explanation: 'ROLLBACK restores the database to its clean state prior to BEGIN, preserving atomicity.',
      },
      {
        id: 'db-q13',
        number: 13,
        format: 'multi',
        marks: 2,
        prompt: 'Which anomalies can occur in an unnormalized database table?',
        instruction: 'Select all that apply.',
        multiOptions: [
          'Update Anomaly',
          'Insertion Anomaly',
          'Deletion Anomaly',
          'Compilation Anomaly',
        ],
        correctMultiOptions: ['Update Anomaly', 'Insertion Anomaly', 'Deletion Anomaly'],
        explanation: 'Redundant unnormalized schemas suffer from update, insertion, and deletion anomalies.',
      },
      {
        id: 'db-q14',
        number: 14,
        format: 'short',
        marks: 2,
        prompt: 'Describe one practical trade-off of adding too many indexes to a write-heavy table.',
        instruction: 'Maximum 300 characters.',
        maxChars: 300,
        placeholder: 'Describe the write/storage trade-off concisely...',
        expectedKeywords: ['write', 'insert', 'update', 'slow', 'overhead', 'storage'],
        explanation: 'Every INSERT, UPDATE, or DELETE must also update each index, increasing write latency and disk usage.',
      },
      {
        id: 'db-q15',
        number: 15,
        format: 'fill',
        marks: 2,
        prompt: 'Complete the SQL query lifecycle statement below:',
        fillBefore: 'The',
        fillMiddle: 'inspects table statistics to select the lowest-cost',
        fillAfter: 'for a SQL statement.',
        blank1Placeholder: 'engine component',
        blank2Placeholder: 'execution strategy',
        correctBlanks: ['query planner', 'execution plan'],
        explanation: 'The query planner (or optimizer) evaluates table statistics to pick an efficient execution plan.',
      },
    ],
  },
  'frontend-architecture-quiz': {
    id: 'frontend-architecture-quiz',
    courseId: 'full-stack-web',
    courseTitle: 'Complete Full Stack Web Development',
    title: 'Frontend Architecture — Quiz 02',
    timeLimitMinutes: 20,
    initialRemainingSeconds: 19 * 60 + 15,
    attemptLabel: '1 of 2',
    defaultQuestionNumber: 1,
    rules: [
      'Covers React component composition, derived state, TypeScript props, and accessible HTML semantics.',
      'Answers save automatically as you progress through all 10 questions.',
    ],
    initialFlaggedIds: [],
    initialAnswers: {},
    questions: [
      {
        id: 'fe-q1',
        number: 1,
        format: 'mcq',
        marks: 2,
        prompt: 'Why should interactive actions use native <button> elements rather than clickable <div> elements?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. Native buttons provide built-in keyboard focus, Enter/Space activation, and accessibility roles' },
          { key: 'B', label: 'B. Div elements cannot render text children in React 19' },
          { key: 'C', label: 'C. Buttons automatically prevent network requests' },
          { key: 'D', label: 'D. Native buttons bypass CSS specificity' },
        ],
        correctOption: 'A',
        explanation: 'Native <button> elements expose button semantics to screen readers and handle keyboard activation automatically.',
      },
      {
        id: 'fe-q2',
        number: 2,
        format: 'tf',
        marks: 2,
        prompt: 'Values that can be computed directly from props or existing state should be derived during render rather than duplicated in separate state.',
        instruction: 'Select True or False.',
        correctBoolean: true,
        explanation: 'Deriving computed values eliminates synchronization bugs between redundant state variables.',
      },
      {
        id: 'fe-q3',
        number: 3,
        format: 'multi',
        marks: 2,
        prompt: 'Which patterns help prevent excessive prop drilling in React applications?',
        instruction: 'Select all that apply.',
        multiOptions: [
          'Children composition in layout shells',
          'React Context for shared session state',
          'Mutating parent props inside child effects',
        ],
        correctMultiOptions: [
          'Children composition in layout shells',
          'React Context for shared session state',
        ],
        explanation: 'Composition with children and scoped Context keep component APIs clean without mutating props.',
      },
      {
        id: 'fe-q4',
        number: 4,
        format: 'short',
        marks: 2,
        prompt: 'When is returning a cleanup function from useEffect essential?',
        instruction: 'Maximum 300 characters.',
        maxChars: 300,
        placeholder: 'Explain briefly...',
        expectedKeywords: ['timer', 'interval', 'listener', 'cancel', 'abort', 'leak', 'unmount'],
        explanation: 'Cleanup functions clear timers, remove event listeners, or cancel stale async fetches on unmount or dependency change.',
      },
      {
        id: 'fe-q5',
        number: 5,
        format: 'fill',
        marks: 2,
        prompt: 'Complete the TypeScript component design principle:',
        fillBefore: 'Use',
        fillMiddle: 'to narrow component variants cleanly without invalid',
        fillAfter: 'combinations.',
        blank1Placeholder: 'type pattern',
        blank2Placeholder: 'prop state',
        correctBlanks: ['discriminated unions', 'boolean'],
        explanation: 'Discriminated unions enforce mutually exclusive prop combinations at compile time.',
      },
      {
        id: 'fe-q6',
        number: 6,
        format: 'mcq',
        marks: 2,
        prompt: 'Which ARIA attribute communicates the currently active step in a multi-question navigator?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. aria-current="step"' },
          { key: 'B', label: 'B. aria-hidden="true"' },
          { key: 'C', label: 'C. aria-colcount="1"' },
          { key: 'D', label: 'D. aria-disabled="false"' },
        ],
        correctOption: 'A',
        explanation: 'aria-current="step" informs assistive technology which step in a sequence is currently active.',
      },
      {
        id: 'fe-q7',
        number: 7,
        format: 'tf',
        marks: 2,
        prompt: 'Animating layout properties like width and top on every scroll tick is faster than animating transform and opacity.',
        instruction: 'Select True or False.',
        correctBoolean: false,
        explanation: 'transform and opacity stay on the compositor thread, whereas width/top trigger layout reflow.',
      },
      {
        id: 'fe-q8',
        number: 8,
        format: 'mcq',
        marks: 2,
        prompt: 'Which CSS Grid utility creates a responsive 1-column mobile layout expanding to 12 columns on large screens?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. grid-cols-1 lg:grid-cols-12' },
          { key: 'B', label: 'B. flex-wrap lg:flex-row' },
          { key: 'C', label: 'C. columns-1 lg:columns-12' },
          { key: 'D', label: 'D. grid-flow-dense' },
        ],
        correctOption: 'A',
        explanation: 'grid-cols-1 lg:grid-cols-12 switches cleanly from stacked mobile blocks to a 12-column desktop grid.',
      },
      {
        id: 'fe-q9',
        number: 9,
        format: 'multi',
        marks: 2,
        prompt: 'Which checks belong in a pre-release frontend verification suite?',
        instruction: 'Select all that apply.',
        multiOptions: [
          'TypeScript compilation & lint check',
          'Unit tests on pure state helpers',
          'Keyboard & mobile overflow inspection',
        ],
        correctMultiOptions: [
          'TypeScript compilation & lint check',
          'Unit tests on pure state helpers',
          'Keyboard & mobile overflow inspection',
        ],
        explanation: 'Combining static typechecks, logic tests, and responsive accessibility checks catches regressions early.',
      },
      {
        id: 'fe-q10',
        number: 10,
        format: 'mcq',
        marks: 2,
        prompt: 'Why should numeric counters and countdown timers use font-variant-numeric: tabular-nums?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. Fixed-width digits prevent horizontal jitter as timers update' },
          { key: 'B', label: 'B. It converts numbers into base64 strings' },
          { key: 'C', label: 'C. It automatically translates numbers into Roman numerals' },
          { key: 'D', label: 'D. It disables font anti-aliasing' },
        ],
        correctOption: 'A',
        explanation: 'Tabular figures give every digit identical advance width so live counters never shift adjacent controls.',
      },
    ],
  },
  'python-weekly-quiz': {
    id: 'python-weekly-quiz',
    courseId: 'python-data-science',
    courseTitle: 'Python for Data Science',
    title: 'DataFrames & Aggregations — Weekly Quiz',
    timeLimitMinutes: 20,
    initialRemainingSeconds: 17 * 60 + 20,
    attemptLabel: '1 of 2',
    defaultQuestionNumber: 1,
    rules: [
      'Covers NumPy vectorization, Pandas merges, missing-value handling, and groupby aggregations.',
      'Your progress is auto-saved after every answer change.',
    ],
    initialFlaggedIds: [],
    initialAnswers: {},
    questions: [
      {
        id: 'py-q1',
        number: 1,
        format: 'mcq',
        marks: 2,
        prompt: 'Which Pandas merge strategy retains every row from the left DataFrame even when no match exists on the right?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. how="left"' },
          { key: 'B', label: 'B. how="inner"' },
          { key: 'C', label: 'C. how="cross"' },
          { key: 'D', label: 'D. how="right"' },
        ],
        correctOption: 'A',
        explanation: 'A left join preserves all keys from the left DataFrame and fills unmatched right columns with NaN.',
      },
      {
        id: 'py-q2',
        number: 2,
        format: 'tf',
        marks: 2,
        prompt: 'NumPy vectorized operations execute in compiled C loops and are typically orders of magnitude faster than Python for-loops.',
        instruction: 'Select True or False.',
        correctBoolean: true,
        explanation: 'Vectorized ufuncs operate on contiguous typed arrays without per-element Python interpreter overhead.',
      },
      {
        id: 'py-q3',
        number: 3,
        format: 'multi',
        marks: 2,
        prompt: 'Which Pandas methods inspect or handle missing (NaN) values?',
        instruction: 'Select all that apply.',
        multiOptions: ['df.isna()', 'df.fillna()', 'df.dropna()', 'df.to_pickle()'],
        correctMultiOptions: ['df.isna()', 'df.fillna()', 'df.dropna()'],
        explanation: 'isna(), fillna(), and dropna() detect, impute, or filter missing entries.',
      },
      {
        id: 'py-q4',
        number: 4,
        format: 'short',
        marks: 2,
        prompt: 'Why should you inspect df.dtypes before running numeric aggregations on an imported CSV?',
        instruction: 'Maximum 300 characters.',
        maxChars: 300,
        placeholder: 'Write your explanation...',
        expectedKeywords: ['string', 'object', 'type', 'coerce', 'numeric', 'error', 'null'],
        explanation: 'Mixed tokens or currency symbols can cause numeric columns to parse as object/string, skewing or failing math operations.',
      },
      {
        id: 'py-q5',
        number: 5,
        format: 'fill',
        marks: 2,
        prompt: 'Complete the Pandas aggregation pattern:',
        fillBefore: 'Use',
        fillMiddle: 'followed by',
        fillAfter: 'to compute named summary columns per cohort.',
        blank1Placeholder: 'grouping method',
        blank2Placeholder: 'aggregation method',
        correctBlanks: ['groupby', 'agg'],
        explanation: 'df.groupby(...).agg(named_col=("col", "mean")) produces clean, flat summary columns.',
      },
      {
        id: 'py-q6',
        number: 6,
        format: 'mcq',
        marks: 2,
        prompt: 'Which accessor selects rows and columns strictly by label rather than integer position?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. df.loc[...]' },
          { key: 'B', label: 'B. df.iloc[...]' },
          { key: 'C', label: 'C. df.iat[...]' },
          { key: 'D', label: 'D. df.shape' },
        ],
        correctOption: 'A',
        explanation: '.loc selects by explicit index/column labels, whereas .iloc selects by 0-based integer positions.',
      },
      {
        id: 'py-q7',
        number: 7,
        format: 'tf',
        marks: 2,
        prompt: 'Chained indexing such as df[df["score"] > 80]["grade"] = "A" can trigger SettingWithCopyWarning.',
        instruction: 'Select True or False.',
        correctBoolean: true,
        explanation: 'Use df.loc[df["score"] > 80, "grade"] = "A" for guaranteed in-place assignment.',
      },
      {
        id: 'py-q8',
        number: 8,
        format: 'mcq',
        marks: 2,
        prompt: 'What does df.describe() output by default on a DataFrame with numeric columns?',
        instruction: 'Select one option.',
        options: [
          { key: 'A', label: 'A. Count, mean, std, min, quartiles, and max' },
          { key: 'B', label: 'B. SQL schema DDL statements' },
          { key: 'C', label: 'C. Scatter plot SVG coordinates' },
          { key: 'D', label: 'D. Memory addresses of each object' },
        ],
        correctOption: 'A',
        explanation: 'describe() summarizes central tendency, dispersion, and distribution quartiles.',
      },
    ],
  },
};

export const ASSESSMENT_QUIZ_LIST: AssessmentQuiz[] = Object.values(ASSESSMENT_QUIZZES);

export function resolveAssessmentQuiz(quizId?: string | null): AssessmentQuiz {
  if (quizId && Object.prototype.hasOwnProperty.call(ASSESSMENT_QUIZZES, quizId)) {
    return ASSESSMENT_QUIZZES[quizId];
  }
  return ASSESSMENT_QUIZZES['database-fundamentals-quiz-01'];
}

export function isQuestionAnswered(
  question: AssessmentQuestion,
  answer: AssessmentAnswerValue | undefined
): boolean {
  if (!answer) return false;
  if (question.format === 'mcq' && answer.kind === 'mcq') {
    return answer.selectedOption.trim().length > 0;
  }
  if (question.format === 'multi' && answer.kind === 'multi') {
    return answer.selectedOptions.length > 0;
  }
  if (question.format === 'tf' && answer.kind === 'tf') {
    return answer.value !== null;
  }
  if (question.format === 'short' && answer.kind === 'short') {
    return answer.text.trim().length > 0;
  }
  if (question.format === 'fill' && answer.kind === 'fill') {
    return answer.blank1.trim().length > 0 && answer.blank2.trim().length > 0;
  }
  return false;
}

export function computeAssessmentStats(
  quiz: AssessmentQuiz,
  answers: Record<string, AssessmentAnswerValue>,
  flaggedIds: string[]
): AssessmentStats {
  const totalQuestions = quiz.questions.length;
  const totalMarks = quiz.questions.reduce((sum, q) => sum + q.marks, 0);
  let answeredCount = 0;
  for (const q of quiz.questions) {
    if (isQuestionAnswered(q, answers[q.id])) {
      answeredCount += 1;
    }
  }
  const unansweredCount = totalQuestions - answeredCount;
  const flaggedCount = flaggedIds.filter((id) => quiz.questions.some((q) => q.id === id)).length;

  return {
    totalQuestions,
    totalMarks,
    answeredCount,
    unansweredCount,
    flaggedCount,
  };
}

export function formatCountdownMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeBlank(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function gradeAssessmentAttempt(
  quiz: AssessmentQuiz,
  answers: Record<string, AssessmentAnswerValue>
): AssessmentGradingSummary {
  const results: AssessmentQuestionResult[] = [];
  let earnedMarks = 0;
  let totalMarks = 0;
  let answeredCount = 0;

  for (const q of quiz.questions) {
    totalMarks += q.marks;
    const ans = answers[q.id];
    const answered = isQuestionAnswered(q, ans);
    if (answered) answeredCount += 1;

    let status: AssessmentQuestionResult['status'] = 'unanswered';
    let awardedMarks = 0;

    if (answered && ans) {
      if (q.format === 'mcq' && ans.kind === 'mcq') {
        const correct = ans.selectedOption === q.correctOption;
        status = correct ? 'correct' : 'incorrect';
        awardedMarks = correct ? q.marks : 0;
      } else if (q.format === 'tf' && ans.kind === 'tf') {
        const correct = ans.value === q.correctBoolean;
        status = correct ? 'correct' : 'incorrect';
        awardedMarks = correct ? q.marks : 0;
      } else if (q.format === 'multi' && ans.kind === 'multi') {
        const expected = [...(q.correctMultiOptions || [])].sort();
        const actual = [...ans.selectedOptions].sort();
        const exactMatch =
          expected.length === actual.length &&
          expected.every((val, idx) => val === actual[idx]);
        status = exactMatch ? 'correct' : 'incorrect';
        awardedMarks = exactMatch ? q.marks : 0;
      } else if (q.format === 'fill' && ans.kind === 'fill') {
        const [e1, e2] = q.correctBlanks || ['', ''];
        const match1 = normalizeBlank(ans.blank1) === normalizeBlank(e1);
        const match2 = normalizeBlank(ans.blank2) === normalizeBlank(e2);
        status = match1 && match2 ? 'correct' : 'incorrect';
        awardedMarks = match1 && match2 ? q.marks : 0;
      } else if (q.format === 'short' && ans.kind === 'short') {
        const lower = ans.text.toLowerCase();
        const keywords = q.expectedKeywords || [];
        const hits = keywords.filter((kw) => lower.includes(kw.toLowerCase())).length;
        if (hits >= 2 || (keywords.length === 0 && ans.text.trim().length >= 20)) {
          status = 'correct';
          awardedMarks = q.marks;
        } else {
          status = 'pending-review';
          awardedMarks = 0;
        }
      }
    }

    earnedMarks += awardedMarks;
    results.push({
      questionId: q.id,
      number: q.number,
      prompt: q.prompt,
      format: q.format,
      marks: q.marks,
      earnedMarks: awardedMarks,
      status,
      explanation: q.explanation,
    });
  }

  const accuracyPercent = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
  return {
    totalMarks,
    earnedMarks,
    accuracyPercent,
    answeredCount,
    totalQuestions: quiz.questions.length,
    results,
  };
}
