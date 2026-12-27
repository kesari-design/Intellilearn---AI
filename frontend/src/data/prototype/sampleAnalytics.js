/**
 * Isolated prototype fixtures for Dashboard KPIs, Weekly Progress,
 * Recommended Topics, and Topbar Notifications.
 */

export const sampleDashboardSummary = {
  totalDocuments: 8,
  learningHours: 17.5,
  quizAccuracy: 86,
  learningStreakDays: 12,
  weeklyProgress: [
    { day: 'Mon', dayTe: 'సోమ', hours: 1.8, accuracy: 74 },
    { day: 'Tue', dayTe: 'మంగళ', hours: 2.4, accuracy: 78 },
    { day: 'Wed', dayTe: 'బుధ', hours: 2.1, accuracy: 81 },
    { day: 'Thu', dayTe: 'గురు', hours: 3.0, accuracy: 84 },
    { day: 'Fri', dayTe: 'శుక్ర', hours: 2.6, accuracy: 87 },
    { day: 'Sat', dayTe: 'శని', hours: 3.4, accuracy: 91 },
    { day: 'Sun', dayTe: 'ఆది', hours: 2.2, accuracy: 88 },
  ],
  continueLearning: [
    {
      id: 'cont-1',
      documentId: 'doc-dl-01',
      title: 'Deep Learning & Neural Networks',
      chapter: 'Ch 2 · Backpropagation & Gradient Descent',
      progress: 72,
      lastPage: 31,
      totalPages: 86,
      targetRoute: '/app/chat',
    },
    {
      id: 'cont-2',
      documentId: 'doc-os-02',
      title: 'Operating Systems Concepts',
      chapter: 'Ch 3 · Virtual Memory & Paging',
      progress: 48,
      lastPage: 47,
      totalPages: 64,
      targetRoute: '/app/summaries',
    },
  ],
  recommendedTopics: [
    {
      id: 'rec-1',
      topic: 'Vanishing Gradient Problem',
      subject: 'Artificial Intelligence',
      accuracy: 58,
      priority: 'high',
      targetRoute: '/app/flashcards',
    },
    {
      id: 'rec-2',
      topic: 'BCNF vs 3NF Decomposition',
      subject: 'Database Systems',
      accuracy: 69,
      priority: 'medium',
      targetRoute: '/app/quizzes',
    },
    {
      id: 'rec-3',
      topic: 'Page Replacement Policies (LRU)',
      subject: 'Computer Science',
      accuracy: 77,
      priority: 'low',
      targetRoute: '/app/flashcards',
    },
  ],
};

export const sampleNotifications = [
  {
    id: 'notif-1',
    title: 'OCR indexing complete',
    titleTe: 'OCR ఇండెక్సింగ్ పూర్తయింది',
    detail: 'Deep Learning & Neural Networks is ready for AI Chat.',
    detailTe: 'Deep Learning & Neural Networks AI చాట్ కోసం సిద్ధంగా ఉంది.',
    time: '12m',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'Daily revision reminder',
    titleTe: 'రోజువారీ పునఃసమీక్ష రిమైండర్',
    detail: '14 flashcards are due for review in Virtual Memory.',
    detailTe: 'Virtual Memoryలో 14 ఫ్లాష్‌కార్డులు సమీక్ష కోసం ఉన్నాయి.',
    time: '2h',
    unread: true,
  },
  {
    id: 'notif-3',
    title: '12-day streak milestone',
    titleTe: '12-రోజుల స్ట్రీక్ మైలురాయి',
    detail: 'Great consistency! Keep going for a 14-day badge.',
    detailTe: 'అద్భుతమైన నిలకడ! 14-రోజుల బ్యాడ్జ్ కోసం కొనసాగండి.',
    time: '1d',
    unread: false,
  },
];

export const sampleFullAnalytics = {
  totalFocusHours30d: 48.5,
  avgQuizScore: 84,
  longestStreak: 16,
  topicsMastered: 11,
  quizScoreTrend: [
    { attempt: 'Q1', score: 68 },
    { attempt: 'Q2', score: 72 },
    { attempt: 'Q3', score: 76 },
    { attempt: 'Q4', score: 74 },
    { attempt: 'Q5', score: 82 },
    { attempt: 'Q6', score: 86 },
    { attempt: 'Q7', score: 89 },
    { attempt: 'Q8', score: 92 },
  ],
  topicMastery: [
    { topic: 'Perceptrons', score: 92 },
    { topic: 'RAG & FAISS', score: 88 },
    { topic: 'Transformers', score: 82 },
    { topic: 'Scheduling', score: 79 },
    { topic: 'Virtual Mem', score: 71 },
    { topic: 'Backprop', score: 64 },
    { topic: 'Vanishing Grad', score: 56 },
  ],
  subjectDistribution: [
    { name: 'AI & Deep Learning', hours: 21.5 },
    { name: 'Operating Systems', hours: 12.0 },
    { name: 'NLP & RAG', hours: 9.5 },
    { name: 'DBMS', hours: 5.5 },
  ],
  strongTopics: [
    { name: 'Perceptrons & ReLU', score: 92, doc: 'Deep Learning & Neural Networks' },
    { name: 'Multilingual RAG Pipeline', score: 88, doc: 'NLP & Transformers' },
    { name: 'Process Scheduling', score: 84, doc: 'Operating Systems Concepts' },
  ],
  weakTopics: [
    { name: 'Vanishing Gradient Problem', score: 56, doc: 'Deep Learning & Neural Networks', route: '/app/flashcards' },
    { name: 'BCNF Decomposition', score: 63, doc: 'Database Normalization Notes', route: '/app/quizzes' },
    { name: 'Belady’s Anomaly (FIFO)', score: 67, doc: 'Operating Systems Concepts', route: '/app/chat' },
  ],
  // 28 days intensity levels (0–4)
  heatmap: [
    2, 3, 1, 0, 2, 4, 3,
    1, 2, 3, 2, 3, 4, 2,
    0, 1, 3, 4, 3, 2, 3,
    2, 3, 4, 3, 2, 4, 3,
  ],
};
