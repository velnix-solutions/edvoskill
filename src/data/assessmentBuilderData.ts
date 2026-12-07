import {
  AssessmentBuilderDraft,
  AssessmentQuestionBankItem,
  BuilderAssessmentQuestion,
  BuilderQuestionType,
} from '../types/edvoskill';

export const ASSESSMENT_BUILDER_COURSES = [
  'Full-Stack Web Engineering',
  'AI Agents & Prompt Systems',
  'TypeScript System Design',
] as const;

export const BUILDER_QUESTION_TYPES: { value: BuilderQuestionType; label: string }[] = [
  { value: 'mcq', label: 'Multiple Choice' },
  { value: 'multi', label: 'Multiple Select' },
  { value: 'tf', label: 'True / False' },
  { value: 'short', label: 'Short Answer' },
  { value: 'long', label: 'Long Answer' },
  { value: 'blank', label: 'Fill in the Blanks' },
  { value: 'match', label: 'Matching' },
];

export function getQuestionTypeLabel(type: BuilderQuestionType): string {
  return BUILDER_QUESTION_TYPES.find((t) => t.value === type)?.label ?? 'Multiple Choice';
}

export const INITIAL_ASSESSMENT_BUILDER_DRAFT: AssessmentBuilderDraft = {
  id: 'ab-module3-state-quiz',
  title: 'Module 3: State & Architecture Quiz',
  courseTitle: 'Full-Stack Web Engineering',
  assessmentType: 'Quiz',
  durationMinutes: 30,
  passingScorePercent: 70,
  maxAttemptsLabel: '2 Attempts',
  randomizeQuestions: true,
  showResultsImmediately: true,
  status: 'Draft',
  updatedLabel: 'All changes saved • Just now',
  questions: [
    {
      id: 'ab-q1',
      type: 'mcq',
      prompt:
        'Which pattern avoids stale closures when updating state based on the previous value?',
      marks: 5,
      explanation:
        'Passing an updater function setCount(c => c + 1) receives the latest queued state.',
      options: [
        { id: 'ab-q1-o1', text: 'Functional state updater setCount(c => c + 1)', isCorrect: true },
        { id: 'ab-q1-o2', text: 'Direct state mutation', isCorrect: false },
        { id: 'ab-q1-o3', text: 'Using var inside render', isCorrect: false },
      ],
    },
    {
      id: 'ab-q2',
      type: 'multi',
      prompt:
        'Which of the following are valid reasons to lift state up to a shared ancestor?',
      marks: 5,
      explanation:
        'Shared state avoids divergent copies when two sibling components must stay synchronized.',
      options: [
        {
          id: 'ab-q2-o1',
          text: 'Two sibling components must stay synchronized',
          isCorrect: true,
        },
        {
          id: 'ab-q2-o2',
          text: 'Deriving values from a single source of truth',
          isCorrect: true,
        },
        { id: 'ab-q2-o3', text: 'Avoiding CSS stylesheets', isCorrect: false },
      ],
    },
    {
      id: 'ab-q3',
      type: 'tf',
      prompt:
        'True or False: Context updates re-render every consumer reading that context value.',
      marks: 5,
      explanation: 'Any component subscribed to useContext re-renders when the provider value reference changes.',
      trueFalseAnswer: 'true',
    },
    {
      id: 'ab-q4',
      type: 'short',
      prompt: 'Describe when to use useReducer instead of useState in a React component.',
      marks: 10,
      explanation:
        'useReducer centralizes multi-field transitions and makes complex updates testable.',
      rubricGuide:
        'Award full marks for mentioning complex multi-field state transitions or next state depending on previous state.',
    },
  ],
};

export const QUESTION_BANK_ITEMS: AssessmentQuestionBankItem[] = [
  {
    id: 'qb-normalized-state',
    title: 'What is the primary benefit of normalized client state?',
    type: 'mcq',
    typeLabel: 'Multiple Choice',
    topic: 'State Management',
    marks: 5,
    explanation: 'Normalized lookup maps prevent duplicate updates across nested trees.',
    options: [
      { id: 'qb-o1', text: 'Eliminates duplicated entities and O(n) updates', isCorrect: true },
      { id: 'qb-o2', text: 'Disables React strict mode warnings', isCorrect: false },
      { id: 'qb-o3', text: 'Replaces HTTP authentication headers', isCorrect: false },
    ],
  },
  {
    id: 'qb-rsc-vs-client',
    title: 'Explain when to prefer Server Components over Client Components.',
    type: 'short',
    typeLabel: 'Short Answer',
    topic: 'React Architecture',
    marks: 10,
    explanation: 'Server Components keep heavy dependencies and direct data access off the client bundle.',
    rubricGuide:
      'Award full credit for citing bundle size reduction, server data access, and non-interactive rendering.',
  },
  {
    id: 'qb-discriminated-unions',
    title: 'Discriminated union types guarantee exhaustive switch checks at compile time.',
    type: 'tf',
    typeLabel: 'True / False',
    topic: 'TypeScript Architecture',
    marks: 5,
    explanation: 'Combining a literal tag property with never-checks ensures compiler coverage.',
  },
];

export function cloneAssessmentDraft(
  source: AssessmentBuilderDraft = INITIAL_ASSESSMENT_BUILDER_DRAFT
): AssessmentBuilderDraft {
  return {
    ...source,
    questions: source.questions.map((q) => ({
      ...q,
      options: q.options?.map((o) => ({ ...o })),
      matchingPairs: q.matchingPairs?.map((p) => ({ ...p })),
    })),
  };
}

export function computeAssessmentTotals(draft: AssessmentBuilderDraft): {
  totalQuestions: number;
  totalMarks: number;
} {
  const totalQuestions = draft.questions.length;
  const totalMarks = draft.questions.reduce(
    (sum, q) => sum + (Number.isFinite(q.marks) && q.marks > 0 ? q.marks : 0),
    0
  );
  return { totalQuestions, totalMarks };
}

export function validateAssessmentDraft(draft: AssessmentBuilderDraft): {
  valid: boolean;
  titleAndCourseComplete: boolean;
  questionsAndMarksComplete: boolean;
  timingAndAttemptsComplete: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const titleAndCourseComplete =
    draft.title.trim().length >= 3 && draft.courseTitle.trim().length >= 2;
  if (!titleAndCourseComplete) {
    errors.push('Enter an assessment title of at least 3 characters and select a course.');
  }

  const invalidQuestion = draft.questions.find(
    (q) =>
      q.prompt.trim().length < 3 ||
      !Number.isFinite(q.marks) ||
      q.marks < 1 ||
      ((q.type === 'mcq' || q.type === 'multi') &&
        (!q.options || q.options.length < 2 || !q.options.some((o) => o.isCorrect)))
  );
  const questionsAndMarksComplete = draft.questions.length > 0 && !invalidQuestion;
  if (draft.questions.length === 0) {
    errors.push('Add at least one question before publishing.');
  } else if (invalidQuestion) {
    errors.push(
      'Please ensure every question has a prompt, at least 1 mark, and a marked correct answer.'
    );
  }

  const timingAndAttemptsComplete =
    Number.isFinite(draft.durationMinutes) &&
    draft.durationMinutes >= 1 &&
    draft.passingScorePercent >= 1 &&
    draft.passingScorePercent <= 100;
  if (!timingAndAttemptsComplete) {
    errors.push('Set a valid duration (1+ min) and passing score (1–100%).');
  }

  return {
    valid: errors.length === 0,
    titleAndCourseComplete,
    questionsAndMarksComplete,
    timingAndAttemptsComplete,
    errors,
  };
}

export function createBlankQuestion(indexNumber: number): BuilderAssessmentQuestion {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return {
    id: `ab-q-${stamp}`,
    type: 'mcq',
    prompt: `New Question ${indexNumber}`,
    marks: 5,
    explanation: '',
    options: [
      { id: `opt-${stamp}-1`, text: 'Option A', isCorrect: true },
      { id: `opt-${stamp}-2`, text: 'Option B', isCorrect: false },
    ],
  };
}

export function addQuestionToAssessment(
  draft: AssessmentBuilderDraft,
  customQuestion?: BuilderAssessmentQuestion
): { draft: AssessmentBuilderDraft; addedId: string } {
  const nextQuestion = customQuestion ?? createBlankQuestion(draft.questions.length + 1);
  return {
    draft: {
      ...draft,
      questions: [...draft.questions, nextQuestion],
    },
    addedId: nextQuestion.id,
  };
}

export function duplicateQuestionInAssessment(
  draft: AssessmentBuilderDraft,
  questionId: string
): { draft: AssessmentBuilderDraft; duplicatedId: string | null } {
  const idx = draft.questions.findIndex((q) => q.id === questionId);
  if (idx < 0) return { draft, duplicatedId: null };
  const source = draft.questions[idx];
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const copy: BuilderAssessmentQuestion = {
    ...source,
    id: `ab-q-${stamp}`,
    prompt: `${source.prompt} (Copy)`,
    options: source.options?.map((o, i) => ({ ...o, id: `opt-${stamp}-${i}` })),
    matchingPairs: source.matchingPairs?.map((p, i) => ({ ...p, id: `pair-${stamp}-${i}` })),
  };
  const nextQuestions = [...draft.questions];
  nextQuestions.splice(idx + 1, 0, copy);
  return {
    draft: {
      ...draft,
      questions: nextQuestions,
    },
    duplicatedId: copy.id,
  };
}

export function updateQuestionInAssessment(
  draft: AssessmentBuilderDraft,
  updated: BuilderAssessmentQuestion
): AssessmentBuilderDraft {
  return {
    ...draft,
    questions: draft.questions.map((q) => (q.id === updated.id ? updated : q)),
  };
}

export function removeQuestionFromAssessment(
  draft: AssessmentBuilderDraft,
  questionId: string
): AssessmentBuilderDraft {
  return {
    ...draft,
    questions: draft.questions.filter((q) => q.id !== questionId),
  };
}

export function moveQuestionInAssessment(
  draft: AssessmentBuilderDraft,
  questionId: string,
  direction: 'up' | 'down'
): AssessmentBuilderDraft {
  const idx = draft.questions.findIndex((q) => q.id === questionId);
  if (idx < 0) return draft;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= draft.questions.length) return draft;
  const next = [...draft.questions];
  const [item] = next.splice(idx, 1);
  next.splice(targetIdx, 0, item);
  return {
    ...draft,
    questions: next,
  };
}

export function importFromQuestionBank(
  draft: AssessmentBuilderDraft,
  bankItem: AssessmentQuestionBankItem
): { draft: AssessmentBuilderDraft; importedId: string } {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const imported: BuilderAssessmentQuestion = {
    id: `ab-qb-${stamp}`,
    type: bankItem.type,
    prompt: bankItem.title,
    marks: bankItem.marks,
    explanation: bankItem.explanation,
    options: bankItem.options?.map((o, i) => ({ ...o, id: `qb-opt-${stamp}-${i}` })),
    trueFalseAnswer: bankItem.type === 'tf' ? 'true' : undefined,
    rubricGuide: bankItem.rubricGuide,
  };
  const { draft: nextDraft, addedId } = addQuestionToAssessment(draft, imported);
  return { draft: nextDraft, importedId: addedId };
}
