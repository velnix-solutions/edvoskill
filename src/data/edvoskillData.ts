import {
  ActivityBar,
  AiExchange,
  AssignmentItem,
  CourseReference,
  CourseSummary,
  GalleryTabId,
  QuizQuestion,
  SkillRecommendation,
} from '../types/edvoskill';

export const HERO_COURSES: CourseSummary[] = [
  {
    id: 'applied-ml',
    title: 'Applied Machine Learning',
    progress: 78,
    moduleInfo: 'Module 6: Neural Optimization · 2h 15m left',
    accent: 'primary',
    instructor: 'Dr. Elena Rostova',
    duration: '8 weeks · 4.5h/wk',
    level: 'Intermediate',
    description:
      'Hands-on foundations of supervised learning, regularization, backpropagation, and gradient optimization with live PyTorch labs.',
    syllabus: [
      'Module 4: Regularization & L2 Weight Decay',
      'Module 5: Batch Normalization & Residual Flows',
      'Module 6: Neural Optimization & AdamW',
    ],
  },
  {
    id: 'distributed-cloud',
    title: 'Distributed Cloud Systems',
    progress: 64,
    moduleInfo: 'Module 4: Consensus Protocols · Lab Ready',
    accent: 'secondary',
    instructor: 'Prof. Marcus Vance',
    duration: '10 weeks · 5h/wk',
    level: 'Advanced',
    description:
      'Design fault-tolerant distributed storage and coordination engines with Raft consensus, vector clocks, and partitioned replication.',
    syllabus: [
      'Module 3: Logical Clocks & Snapshots',
      'Module 4: Raft Leader Election & Log Replication',
      'Module 5: Sharded Transactions & Two-Phase Commit',
    ],
  },
];

export const WEEKLY_ACTIVITY_BARS: ActivityBar[] = [
  { day: 'M', fullDay: 'Monday', hours: 1.4, heightPercent: 45, toneClass: 'bg-primary/50' },
  { day: 'T', fullDay: 'Tuesday', hours: 2.1, heightPercent: 68, toneClass: 'bg-primary/70' },
  { day: 'W', fullDay: 'Wednesday', hours: 2.9, heightPercent: 92, toneClass: 'bg-secondary' },
  { day: 'T', fullDay: 'Thursday', hours: 2.4, heightPercent: 76, toneClass: 'bg-primary' },
  { day: 'F', fullDay: 'Friday', hours: 1.9, heightPercent: 60, toneClass: 'bg-primary/80' },
  { day: 'S', fullDay: 'Saturday', hours: 2.6, heightPercent: 84, toneClass: 'bg-secondary/80' },
  { day: 'S', fullDay: 'Sunday', hours: 1.2, heightPercent: 40, toneClass: 'bg-highlight/60' },
];

export const INITIAL_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'backprop-lab-4',
    title: 'Backprop Lab 4',
    course: 'Applied ML',
    dueLabel: 'Tomorrow',
    dueUrgent: true,
    completed: false,
  },
  {
    id: 'raft-quiz',
    title: 'Raft Consensus Quiz',
    course: 'Distributed Systems',
    dueLabel: 'Fri 5 PM',
    dueUrgent: false,
    completed: false,
  },
];

export const COURSE_REFERENCES: Record<string, CourseReference> = {
  'lecture-04': {
    id: 'lecture-04',
    label: 'Lecture 04 · 18:42',
    icon: 'play_arrow',
    sourceTitle: 'CS402 Lecture 04: Attention & Transformers',
    location: 'Timestamp 18:42 — Variance Scaling Derivation',
    excerpt:
      'Assuming elements of q and k are independent random variables with mean 0 and variance 1, their dot product q·k has mean 0 and variance d_k. Dividing by √d_k restores unit variance before softmax.',
  },
  'reading-14': {
    id: 'reading-14',
    label: 'Reading Packet · p. 14',
    icon: 'description',
    sourceTitle: 'Week 4 Annotated Notes: Scaled Dot-Product Attention',
    location: 'Page 14, Section 3.2 — Softmax Saturation',
    excerpt:
      'Without the 1/√d_k factor, high-dimensional dot products push softmax outputs toward 0 or 1, shrinking ∂softmax/∂z toward zero and stalling early transformer training.',
  },
  'lab-02': {
    id: 'lab-02',
    label: 'Lab 02 · attention.py',
    icon: 'link',
    sourceTitle: 'Lab 02 Starter Code — scaled_dot_product_attention()',
    location: 'src/models/attention.py (Lines 24–33)',
    excerpt: 'Reference implementation used in CS402 Lab 02.',
    codeSnippet: `def scaled_dot_product_attention(q, k, v, mask=None):
    d_k = q.size(-1)
    scores = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(d_k)
    if mask is not None:
        scores = scores.masked_fill(mask == 0, float('-inf'))
    weights = torch.softmax(scores, dim=-1)
    return torch.matmul(weights, v), weights`,
  },
  'lecture-05': {
    id: 'lecture-05',
    label: 'Lecture 05 (14:20)',
    icon: 'play_arrow',
    sourceTitle: 'Applied ML Lecture 05: Deep Optimization',
    location: 'Timestamp 14:20 — Internal Covariate Shift & Smoothness',
    excerpt:
      'Batch Normalization re-centers and re-scales mini-batch activations, reducing sharp curvature spikes in the loss surface and permitting higher stable learning rates.',
  },
};

export const INITIAL_AI_EXCHANGE: AiExchange = {
  id: 'initial',
  question:
    'Why do we divide the dot product by the square root of d_k in Scaled Dot-Product Attention?',
  lead: 'When the key dimension d_k is large, the dot products grow large in magnitude, pushing the softmax function into regions with extremely small gradients.',
  detail:
    'Scaling by 1 / √d_k keeps the variance of the dot products at 1, ensuring stable gradient flow during backpropagation.',
  references: [
    COURSE_REFERENCES['lecture-04'],
    COURSE_REFERENCES['reading-14'],
    COURSE_REFERENCES['lab-02'],
  ],
};

export const FOLLOWUP_EXCHANGES: Record<string, AiExchange> = {
  pytorch: {
    id: 'pytorch',
    question: 'Show a PyTorch example',
    lead: 'Here is the exact scaled dot-product kernel from Lab 02 using torch.matmul and math.sqrt(d_k):',
    detail:
      'Notice that dividing before masking prevents -inf values from being altered, and softmax runs across the key dimension (-1).',
    codeBlock: `import math, torch

d_k = q.size(-1)
scores = (q @ k.transpose(-2, -1)) / math.sqrt(d_k)
if mask is not None:
    scores = scores.masked_fill(mask == 0, -1e9)
attn = torch.softmax(scores, dim=-1)
out = attn @ v`,
    references: [COURSE_REFERENCES['lab-02'], COURSE_REFERENCES['lecture-04']],
  },
  multihead: {
    id: 'multihead',
    question: 'Compare with Multi-Head Attention',
    lead: 'Single-head attention computes one weighted average across all d_model features, whereas Multi-Head Attention projects Q, K, V into h parallel subspaces of size d_k = d_model / h.',
    detail:
      'Each head learns distinct relational patterns (syntactic dependencies vs. long-range coreference) before concatenating outputs and applying W_O.',
    references: [COURSE_REFERENCES['reading-14'], COURSE_REFERENCES['lecture-04']],
  },
  quiz: {
    id: 'quiz',
    question: 'Quiz me on this concept',
    lead: 'Quick checkpoint from CS402 Week 4:',
    detail: 'Select the best answer below to verify your intuition before Lab 02.',
    quizPrompt: {
      question:
        'If Q and K entries have mean 0 and variance 1 with dimension d_k = 64, what is the unscaled standard deviation of Q · K?',
      options: ['1 (unit variance)', '8 (√64)', '64 (d_k)'],
      correctIndex: 1,
      explanation:
        'The variance sums across 64 independent terms (Var = 64), so the standard deviation is √64 = 8. Dividing by √d_k restores unit variance.',
    },
    references: [COURSE_REFERENCES['lecture-04']],
  },
};

export const SKILL_RECOMMENDATIONS: SkillRecommendation[] = [
  {
    id: 'llm-fine-tuning',
    tag: '98% Match',
    tagTone: 'secondary',
    title: 'LLM Fine-Tuning',
    meta: '4h · Intermediate',
    instructor: 'Dr. Priya Nair',
    description:
      'Master LoRA, QLoRA, and instruction-tuning datasets with automated evaluation harnesses.',
    syllabus: ['Adapter Rank Selection', 'Quantized Backpropagation', 'Eval Benchmarks'],
  },
  {
    id: 'vector-indexing',
    tag: 'Skill Gap',
    tagTone: 'highlight',
    title: 'Vector Indexing',
    meta: '2.5h · Lab',
    instructor: 'Samir Patel',
    description:
      'Build hybrid semantic + BM25 retrieval pipelines using HNSW graphs and cosine quantization.',
    syllabus: ['HNSW Graph Traversal', 'Chunking Strategies', 'Recall vs. Latency Tuning'],
  },
  {
    id: 'mlops-pipelines',
    tag: 'Next Step',
    tagTone: 'secondary',
    title: 'MLOps Pipelines',
    meta: '6h · Certificate',
    instructor: 'Hannah Kim',
    description:
      'Automate model registries, drift detection, and canary rollouts in containerized training workflows.',
    syllabus: ['Experiment Tracking', 'CI/CD Model Gates', 'Production Telemetry'],
  },
];

export const GALLERY_TABS: { id: GalleryTabId; label: string; icon: string }[] = [
  { id: 'student', label: 'Student Dashboard', icon: 'dashboard' },
  { id: 'workspace', label: 'Course Workspace', icon: 'menu_book' },
  { id: 'instructor', label: 'Instructor Dashboard', icon: 'co_present' },
  { id: 'assessment', label: 'Assessment Interface', icon: 'assignment_turned_in' },
  { id: 'analytics', label: 'Learning Analytics', icon: 'insights' },
];

export const WORKSPACE_LESSONS = [
  {
    id: '4.1',
    title: '4.1 Attention Mechanisms',
    duration: '15:20',
    transcript:
      'Query-Key compatibility scores compute contextual alignment weights across sequence positions in parallel.',
  },
  {
    id: '4.2',
    title: '4.2 Positional Encoding',
    duration: '12:40',
    transcript:
      'Sinusoidal encodings inject relative token order into permutation-invariant self-attention layers.',
  },
  {
    id: '4.3',
    title: '4.3 Decoder Blocks',
    duration: '18:05',
    transcript:
      'Masked self-attention and encoder-decoder cross-attention enable autoregressive sequence generation.',
  },
];

export const ASSESSMENT_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    prompt:
      'Which component prevents future tokens from influencing the current token during training?',
    options: ['Causal Attention Mask', 'Layer Normalization'],
    correctIndex: 0,
    explanation:
      'An upper-triangular causal mask sets future token logits to -∞ prior to softmax so position t only attends to ≤ t.',
  },
  {
    id: 2,
    prompt:
      'Why are residual connections placed around both self-attention and feed-forward sublayers?',
    options: ['Preserve gradient highways across deep stacks', 'Reduce vocabulary embedding dimension'],
    correctIndex: 0,
    explanation:
      'Skip connections allow gradients to flow directly across stacked transformer blocks without vanishing.',
  },
  {
    id: 3,
    prompt:
      'What does Multi-Head Attention concatenate before applying the final linear projection W_O?',
    options: ['Outputs of all parallel attention heads', 'Raw positional sine/cosine tables'],
    correctIndex: 0,
    explanation:
      'All h head outputs of shape (seq_len, d_v) are concatenated back into d_model before projecting with W_O.',
  },
];
