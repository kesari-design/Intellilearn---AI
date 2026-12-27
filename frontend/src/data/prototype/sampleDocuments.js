/**
 * Isolated prototype fixtures — NEVER import directly inside UI pages/components.
 * Always consume through src/services/* adapters.
 */

export const sampleDocuments = [
  {
    id: 'doc-dl-01',
    title: 'Deep Learning & Neural Networks',
    fileName: 'deep-learning-ch1-4.pdf',
    subject: 'Artificial Intelligence',
    pages: 86,
    sizeBytes: 4_820_000,
    status: 'ready',
    progress: 72,
    isOcr: false,
    language: 'bilingual',
    uploadedAt: '2026-12-20T10:15:00Z',
    excerpt:
      'Backpropagation applies the chain rule of calculus backward from the output loss to compute exact partial derivatives for every trainable weight across hidden layers.',
    chapters: [
      { id: 'ch1', title: 'Perceptrons & Activation Functions', pages: '1–18', progress: 100 },
      { id: 'ch2', title: 'Backpropagation & Gradient Descent', pages: '19–42', progress: 86 },
      { id: 'ch3', title: 'Convolutional Neural Networks', pages: '43–64', progress: 64 },
      { id: 'ch4', title: 'Regularization & Optimization', pages: '65–86', progress: 38 },
    ],
  },
  {
    id: 'doc-os-02',
    title: 'Operating Systems Concepts',
    fileName: 'os-memory-scheduling.pdf',
    subject: 'Computer Science',
    pages: 64,
    sizeBytes: 3_150_000,
    status: 'ready',
    progress: 48,
    isOcr: false,
    language: 'en',
    uploadedAt: '2026-12-18T14:40:00Z',
    excerpt:
      'Demand paging defers loading pages into physical memory until a page fault occurs, enabling larger virtual address spaces with efficient frame allocation via LRU or Clock policies.',
    chapters: [
      { id: 'ch1', title: 'Process Scheduling Algorithms', pages: '1–22', progress: 92 },
      { id: 'ch2', title: 'Deadlocks & Synchronization', pages: '23–41', progress: 45 },
      { id: 'ch3', title: 'Virtual Memory & Paging', pages: '42–64', progress: 12 },
    ],
  },
  {
    id: 'doc-dbms-03',
    title: 'Database Normalization Notes',
    fileName: 'dbms-handwritten-scan.pdf',
    subject: 'Database Systems',
    pages: 28,
    sizeBytes: 2_040_000,
    status: 'processing',
    progress: 15,
    isOcr: true,
    language: 'bilingual',
    uploadedAt: '2026-12-24T09:05:00Z',
    excerpt:
      'A relation is in Boyce-Codd Normal Form (BCNF) if for every non-trivial functional dependency X → Y, X is a superkey of the relation.',
    chapters: [
      { id: 'ch1', title: 'Functional Dependencies', pages: '1–12', progress: 30 },
      { id: 'ch2', title: '1NF, 2NF, 3NF & BCNF', pages: '13–28', progress: 0 },
    ],
  },
  {
    id: 'doc-nlp-04',
    title: 'Natural Language Processing & Transformers',
    fileName: 'nlp-attention-transformers.pdf',
    subject: 'Artificial Intelligence',
    pages: 112,
    sizeBytes: 6_450_000,
    status: 'ready',
    progress: 61,
    isOcr: false,
    language: 'en',
    uploadedAt: '2026-12-15T08:30:00Z',
    excerpt:
      'Scaled dot-product attention computes compatibility weights between queries and keys, divided by √dk to stabilize softmax gradients in high-dimensional embedding spaces.',
    chapters: [
      { id: 'ch1', title: 'Tokenization & Word Embeddings', pages: '1–28', progress: 100 },
      { id: 'ch2', title: 'RNNs, LSTMs & Seq2Seq', pages: '29–58', progress: 84 },
      { id: 'ch3', title: 'Self-Attention & Transformer Architecture', pages: '59–88', progress: 50 },
      { id: 'ch4', title: 'RAG & Multilingual Retrieval', pages: '89–112', progress: 10 },
    ],
  },
  {
    id: 'doc-cn-05',
    title: 'Computer Networks Lecture Slides',
    fileName: 'cn-tcp-routing-unit3.pdf',
    subject: 'Computer Science',
    pages: 45,
    sizeBytes: 1_890_000,
    status: 'queued',
    progress: 0,
    isOcr: false,
    language: 'en',
    uploadedAt: '2026-12-23T17:20:00Z',
    excerpt:
      'TCP congestion control combines slow start, congestion avoidance, fast retransmit, and fast recovery to balance throughput and fairness across shared network links.',
    chapters: [
      { id: 'ch1', title: 'Transport Layer & TCP Handshake', pages: '1–19', progress: 0 },
      { id: 'ch2', title: 'Congestion Control & Routing', pages: '20–45', progress: 0 },
    ],
  },
  {
    id: 'doc-math-06',
    title: 'Probability & Linear Algebra Scan',
    fileName: 'math-eigenvalues-scan.pdf',
    subject: 'Mathematics',
    pages: 34,
    sizeBytes: 5_120_000,
    status: 'failed',
    progress: 0,
    isOcr: true,
    language: 'bilingual',
    uploadedAt: '2026-12-22T11:50:00Z',
    excerpt:
      'Scanned PDF requires OCR re-processing to cleanly extract matrix decompositions, eigenvalues, and Bayes theorem derivations.',
    chapters: [
      { id: 'ch1', title: 'Vectors, Matrices & SVD', pages: '1–18', progress: 0 },
      { id: 'ch2', title: 'Random Variables & Distributions', pages: '19–34', progress: 0 },
    ],
  },
];
