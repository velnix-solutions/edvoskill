import {
  AiAssistantConversation,
  AiCourseContext,
  AiStructuredBlock,
  AiTimeBucket,
  AiWelcomePrompt,
} from '../types/edvoskill';

export const AI_TIME_BUCKETS: AiTimeBucket[] = ['Today', 'Yesterday', 'Previous 7 Days'];

export const AI_WELCOME_PROMPTS: AiWelcomePrompt[] = [
  {
    id: 'explain-concept',
    icon: 'lightbulb',
    tone: 'highlight',
    title: 'Explain a Concept',
    description: 'Understand difficult topics through simple explanations.',
    promptTemplate: (course) =>
      course
        ? `Explain ${course.lesson} from ${course.courseTitle} in simple terms with a practical example.`
        : 'Explain a core computer science or software engineering concept in simple terms with a practical example.',
  },
  {
    id: 'summarize-lesson',
    icon: 'summarize',
    tone: 'secondary',
    title: 'Summarize a Lesson',
    description: 'Turn lengthy course content into clear study notes.',
    promptTemplate: (course) =>
      course
        ? `Summarize the key concepts from ${course.lesson} in ${course.module} into concise study notes.`
        : 'Summarize how relational tables and foreign keys work into clear study notes.',
  },
  {
    id: 'practice-questions',
    icon: 'quiz',
    tone: 'highlight',
    title: 'Practice Questions',
    description: 'Strengthen your understanding with practice questions.',
    promptTemplate: (course) =>
      course
        ? `Create 3 practice questions with explanations for ${course.lesson}.`
        : 'Create 3 practice questions with explanations on 1NF, 2NF, and 3NF normalization.',
  },
  {
    id: 'help-course',
    icon: 'menu_book',
    tone: 'secondary',
    title: 'Help with My Course',
    description: 'Ask questions about your enrolled course materials.',
    promptTemplate: (course) =>
      course
        ? `Help me review the key concepts in ${course.courseTitle} (${course.module}).`
        : 'Help me build a structured 30-minute study plan for my active technical courses.',
  },
];

export const AI_COURSE_CONTEXTS: AiCourseContext[] = [
  {
    courseId: 'database-design-postgres',
    courseTitle: 'Introduction to Database Systems',
    category: 'Database Systems',
    tone: 'secondary',
    module: 'Database Fundamentals',
    lesson: 'Database Normalization',
    sectionRef: 'Database Fundamentals → Database Normalization (Section 2.3 • Page 14)',
    progressPercent: 64,
    resources: [
      {
        id: 'res-norm-pdf',
        icon: 'picture_as_pdf',
        tone: 'secondary',
        title: 'Normalization Rules PDF',
      },
      {
        id: 'res-er-schema',
        icon: 'schema',
        tone: 'highlight',
        title: 'ER Diagram & Schema Examples',
      },
    ],
    quickTools: [
      {
        label: 'Explain this lesson',
        prompt: 'Explain Database Normalization from my current lesson.',
      },
      {
        label: 'Summarize current topic',
        prompt: 'Summarize the key concepts of Database Normalization.',
      },
      {
        label: 'Generate practice questions',
        prompt: 'Generate 3 practice questions on 1NF, 2NF, and 3NF.',
      },
      {
        label: 'Review key concepts',
        prompt: 'Help me review key concepts for Database Fundamentals.',
      },
    ],
  },
  {
    courseId: 'full-stack-web',
    courseTitle: 'Full Stack Web Development',
    category: 'Web Engineering',
    tone: 'primary',
    module: 'Module 4: Modern React Patterns',
    lesson: 'Component Composition & State Architecture',
    sectionRef: 'Module 4 → Component Composition & State Architecture (Section 4.2)',
    progressPercent: 68,
    resources: [
      {
        id: 'res-react-guide',
        icon: 'description',
        tone: 'secondary',
        title: 'Composition Patterns Guide',
      },
      {
        id: 'res-state-checklist',
        icon: 'checklist',
        tone: 'highlight',
        title: 'State & Caching Lab Brief',
      },
    ],
    quickTools: [
      {
        label: 'Explain this lesson',
        prompt: 'Explain component composition versus prop drilling in React with a short example.',
      },
      {
        label: 'Summarize current topic',
        prompt: 'Summarize the key takeaways from Component Composition & State Architecture.',
      },
      {
        label: 'Generate practice questions',
        prompt: 'Generate 3 practice questions about React state boundaries and server caching.',
      },
      {
        label: 'Review key concepts',
        prompt: 'Help me prepare for React Fundamentals Assignment 03.',
      },
    ],
  },
  {
    courseId: 'python-data-science',
    courseTitle: 'Python for Data Science',
    category: 'Data Science',
    tone: 'secondary',
    module: 'Module 2: Tabular Wrangling',
    lesson: 'DataFrame Joins & Grouping',
    sectionRef: 'Module 2 → DataFrame Joins & Grouping (Section 2.4)',
    progressPercent: 42,
    resources: [
      {
        id: 'res-pandas-cheatsheet',
        icon: 'table_chart',
        tone: 'secondary',
        title: 'Pandas Merge & GroupBy Reference',
      },
      {
        id: 'res-numpy-lab',
        icon: 'code',
        tone: 'highlight',
        title: 'Vectorized Aggregation Notebook',
      },
    ],
    quickTools: [
      {
        label: 'Explain this lesson',
        prompt: 'Explain the difference between inner, left, and outer joins in pandas DataFrames.',
      },
      {
        label: 'Summarize current topic',
        prompt: 'Summarize DataFrame joins and groupby aggregations for quick exam review.',
      },
      {
        label: 'Generate practice questions',
        prompt: 'Generate 3 practice questions on groupby and missing-value handling in pandas.',
      },
      {
        label: 'Review key concepts',
        prompt: 'Help me review NumPy broadcasting and DataFrame indexing.',
      },
    ],
  },
  {
    courseId: 'intro-machine-learning',
    courseTitle: 'Introduction to Machine Learning',
    category: 'Artificial Intelligence',
    tone: 'primary',
    module: 'Module 1: Supervised Learning',
    lesson: 'Linear Regression & Gradient Descent',
    sectionRef: 'Module 1 → Linear Regression & Gradient Descent (Section 1.3)',
    progressPercent: 25,
    resources: [
      {
        id: 'res-loss-surface',
        icon: 'functions',
        tone: 'secondary',
        title: 'MSE Loss & Gradient Notes',
      },
      {
        id: 'res-feature-scaling',
        icon: 'analytics',
        tone: 'highlight',
        title: 'Feature Scaling Checklist',
      },
    ],
    quickTools: [
      {
        label: 'Explain this lesson',
        prompt: 'Explain how gradient descent updates weights to minimize mean squared error.',
      },
      {
        label: 'Summarize current topic',
        prompt: 'Summarize linear regression intuition and learning-rate selection.',
      },
      {
        label: 'Generate practice questions',
        prompt: 'Generate 3 practice questions on overfitting, bias-variance, and gradient descent.',
      },
      {
        label: 'Review key concepts',
        prompt: 'Help me review prerequisites for the Machine Learning Project Submission.',
      },
    ],
  },
];

export const INITIAL_AI_CONVERSATIONS: AiAssistantConversation[] = [
  {
    id: 'conv-db-norm',
    title: 'Introduction to Database Normalization',
    bucket: 'Today',
    courseId: 'database-design-postgres',
    updatedLabel: 'Today • 10:24 AM',
    messages: [
      {
        id: 'msg-db-1',
        role: 'student',
        text: 'Can you explain database normalization with a practical example?',
        timestampLabel: '10:24 AM',
      },
      {
        id: 'msg-db-2',
        role: 'assistant',
        timestampLabel: '10:24 AM',
        blocks: [
          {
            type: 'paragraph',
            text: 'Database normalization is a process of organizing data in a database to reduce unnecessary duplication and improve data consistency.',
          },
          {
            type: 'paragraph',
            text: "For example, instead of storing a student's personal details repeatedly in every course enrollment record, you can keep student information in a separate Students table and connect it to enrollments using a Student ID.",
          },
          {
            type: 'heading',
            text: 'Core Normal Forms',
          },
          {
            type: 'ordered-list',
            items: [
              {
                lead: 'First Normal Form (1NF):',
                text: 'Ensure each column holds atomic values with no repeating groups.',
              },
              {
                lead: 'Second Normal Form (2NF):',
                text: 'Remove partial dependencies so non-key attributes depend on the full primary key.',
              },
              {
                lead: 'Third Normal Form (3NF):',
                text: 'Eliminate transitive dependencies between non-key columns.',
              },
            ],
          },
          {
            type: 'table',
            headers: ['Table', 'Stored Columns', 'Purpose'],
            rows: [
              ['Students', 'student_id, full_name, email', 'Single source of student identity'],
              ['Enrollments', 'enrollment_id, student_id, course_id', 'Links students to courses without duplication'],
            ],
          },
        ],
        courseReference: {
          courseId: 'database-design-postgres',
          courseTitle: 'Introduction to Database Systems',
          sectionDetail: 'Database Fundamentals → Database Normalization (Section 2.3 • Page 14)',
        },
        feedback: null,
      },
    ],
  },
  {
    id: 'conv-neural-nets',
    title: 'Understanding Neural Networks',
    bucket: 'Today',
    courseId: 'intro-machine-learning',
    updatedLabel: 'Today • 8:40 AM',
    messages: [
      {
        id: 'msg-nn-1',
        role: 'student',
        text: 'How do activation functions help a neural network learn non-linear patterns?',
        timestampLabel: '8:40 AM',
      },
      {
        id: 'msg-nn-2',
        role: 'assistant',
        timestampLabel: '8:40 AM',
        blocks: [
          {
            type: 'paragraph',
            text: 'Without non-linear activation functions such as ReLU or Sigmoid, stacking multiple linear layers mathematically collapses into a single linear transformation.',
          },
          {
            type: 'heading',
            text: 'Why Non-Linearity Matters',
          },
          {
            type: 'bullet-list',
            items: [
              {
                lead: 'ReLU (max(0, x)):',
                text: 'Preserves positive gradients cleanly and avoids vanishing signals across deep hidden layers.',
              },
              {
                lead: 'Sigmoid / Softmax:',
                text: 'Maps raw scores into calibrated probabilities at the output layer for classification.',
              },
            ],
          },
        ],
        courseReference: {
          courseId: 'intro-machine-learning',
          courseTitle: 'Introduction to Machine Learning',
          sectionDetail: 'Module 1 → Supervised Learning Intuition (Section 1.3)',
        },
        feedback: null,
      },
    ],
  },
  {
    id: 'conv-python-fns',
    title: 'Python Functions Explained',
    bucket: 'Yesterday',
    courseId: 'python-data-science',
    updatedLabel: 'Yesterday',
    messages: [
      {
        id: 'msg-py-1',
        role: 'student',
        text: 'When should I use *args vs **kwargs in reusable Python helpers?',
        timestampLabel: 'Yesterday',
      },
      {
        id: 'msg-py-2',
        role: 'assistant',
        timestampLabel: 'Yesterday',
        blocks: [
          {
            type: 'paragraph',
            text: 'Use *args to accept a variable number of positional arguments as a tuple, and **kwargs to accept named keyword options as a dictionary.',
          },
          {
            type: 'bullet-list',
            items: [
              {
                lead: 'Positional flexibility (*args):',
                text: 'Ideal when summing arbitrary numeric inputs or wrapping utility sequences.',
              },
              {
                lead: 'Named configuration (**kwargs):',
                text: 'Clearer for optional flags such as delimiter, encoding, or timeout settings.',
              },
            ],
          },
        ],
        courseReference: {
          courseId: 'python-data-science',
          courseTitle: 'Python for Data Science',
          sectionDetail: 'Module 2 → Reusable Pipeline Helpers',
        },
        feedback: null,
      },
    ],
  },
  {
    id: 'conv-se-revision',
    title: 'Software Engineering Revision',
    bucket: 'Yesterday',
    courseId: 'full-stack-web',
    updatedLabel: 'Yesterday',
    messages: [
      {
        id: 'msg-se-1',
        role: 'student',
        text: 'Give me a quick revision checklist for React component architecture.',
        timestampLabel: 'Yesterday',
      },
      {
        id: 'msg-se-2',
        role: 'assistant',
        timestampLabel: 'Yesterday',
        blocks: [
          {
            type: 'heading',
            text: 'Architecture Review Checklist',
          },
          {
            type: 'ordered-list',
            items: [
              {
                lead: 'Single responsibility:',
                text: 'Keep presentational view components decoupled from fetch/persistence side effects.',
              },
              {
                lead: 'Explicit state ownership:',
                text: 'Lift shared state to the nearest common parent instead of duplicating state.',
              },
              {
                lead: 'Typed contracts:',
                text: 'Validate API inputs and keep pure helpers testable in isolation.',
              },
            ],
          },
        ],
        courseReference: {
          courseId: 'full-stack-web',
          courseTitle: 'Full Stack Web Development',
          sectionDetail: 'Module 4 → Component Composition & Props (Section 4.2)',
        },
        feedback: null,
      },
    ],
  },
  {
    id: 'conv-ml-fund',
    title: 'Machine Learning Fundamentals',
    bucket: 'Previous 7 Days',
    courseId: 'intro-machine-learning',
    updatedLabel: '4 days ago',
    messages: [
      {
        id: 'msg-ml-1',
        role: 'student',
        text: 'What is the difference between high bias and high variance?',
        timestampLabel: '4 days ago',
      },
      {
        id: 'msg-ml-2',
        role: 'assistant',
        timestampLabel: '4 days ago',
        blocks: [
          {
            type: 'paragraph',
            text: 'High bias means the model is too simple to capture the underlying trend (underfitting), whereas high variance means the model memorizes noise in the training set (overfitting).',
          },
          {
            type: 'table',
            headers: ['Condition', 'Training Error', 'Validation Error'],
            rows: [
              ['High Bias (Underfit)', 'High', 'High'],
              ['Balanced Fit', 'Low', 'Low'],
              ['High Variance (Overfit)', 'Very Low', 'Significantly Higher'],
            ],
          },
        ],
        courseReference: {
          courseId: 'intro-machine-learning',
          courseTitle: 'Introduction to Machine Learning',
          sectionDetail: 'Module 1 → Bias-Variance Tradeoff',
        },
        feedback: null,
      },
    ],
  },
];

export function filterConversations(
  conversations: AiAssistantConversation[],
  query: string
): AiAssistantConversation[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return conversations;
  return conversations.filter((conv) => {
    if (conv.title.toLowerCase().includes(normalized)) return true;
    return conv.messages.some((msg) => {
      if (msg.text && msg.text.toLowerCase().includes(normalized)) return true;
      return (msg.blocks || []).some((block) => {
        if ('text' in block && block.text.toLowerCase().includes(normalized)) return true;
        if ('items' in block) {
          return block.items.some(
            (item) =>
              item.text.toLowerCase().includes(normalized) ||
              (item.lead && item.lead.toLowerCase().includes(normalized))
          );
        }
        return false;
      });
    });
  });
}

export function groupConversationsByBucket(
  conversations: AiAssistantConversation[]
): { bucket: AiTimeBucket; items: AiAssistantConversation[] }[] {
  return AI_TIME_BUCKETS.map((bucket) => ({
    bucket,
    items: conversations.filter((conv) => conv.bucket === bucket),
  })).filter((group) => group.items.length > 0);
}

export function deriveConversationTitle(promptText: string): string {
  const cleaned = promptText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Study Session';
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 41).trimEnd()}...`;
}

function stripInlineMarkdown(value: string): string {
  return value.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').trim();
}

function splitListLead(rawLine: string): { lead?: string; text: string } {
  const boldMatch = rawLine.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (boldMatch) {
    return {
      lead: boldMatch[1].trim(),
      text: stripInlineMarkdown(boldMatch[2]),
    };
  }
  const colonIdx = rawLine.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 42) {
    return {
      lead: stripInlineMarkdown(rawLine.slice(0, colonIdx + 1)),
      text: stripInlineMarkdown(rawLine.slice(colonIdx + 1)),
    };
  }
  return { text: stripInlineMarkdown(rawLine) };
}

export function parseAiReplyToBlocks(rawText: string): AiStructuredBlock[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const blocks: AiStructuredBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown heading
    if (/^#{1,4}\s+/.test(trimmed)) {
      blocks.push({
        type: 'heading',
        text: stripInlineMarkdown(trimmed.replace(/^#{1,4}\s+/, '')),
      });
      i += 1;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => stripInlineMarkdown(cell));

      const headers = parseCells(trimmed);
      i += 2; // Skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseCells(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { lead?: string; text: string }[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(splitListLead(lines[i].trim().replace(/^\d+\.\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ordered-list', items });
      continue;
    }

    // Bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: { lead?: string; text: string }[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(splitListLead(lines[i].trim().replace(/^[-*•]\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'bullet-list', items });
      continue;
    }

    // Paragraph (coalesce contiguous plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim()))
    ) {
      paraLines.push(stripInlineMarkdown(lines[i].trim()));
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks.length > 0 ? blocks : [{ type: 'paragraph', text: rawText.trim() }];
}

export function formatMessagePlainText(blocks: AiStructuredBlock[] | undefined, fallbackText?: string): string {
  if (!blocks || blocks.length === 0) return fallbackText || '';
  return blocks
    .map((block) => {
      if (block.type === 'paragraph' || block.type === 'heading') return block.text;
      if (block.type === 'ordered-list') {
        return block.items
          .map((item, idx) => `${idx + 1}. ${item.lead ? `${item.lead} ` : ''}${item.text}`.trim())
          .join('\n');
      }
      if (block.type === 'bullet-list') {
        return block.items
          .map((item) => `- ${item.lead ? `${item.lead} ` : ''}${item.text}`.trim())
          .join('\n');
      }
      const header = block.headers.join(' | ');
      const rows = block.rows.map((r) => r.join(' | ')).join('\n');
      return `${header}\n${rows}`;
    })
    .join('\n\n');
}
