/**
 * Isolated prototype summaries supporting Short, Detailed, Chapter-wise,
 * Important Points, and Exam Notes modes in both English & Telugu.
 */

export const sampleSummaries = {
  'doc-dl-01': {
    documentId: 'doc-dl-01',
    title: 'Deep Learning & Neural Networks',
    short: {
      en: 'This document covers the foundations of modern neural networks — from single perceptrons and activation functions to backpropagation, CNN feature extraction, and practical optimization/regularization techniques like Dropout, BatchNorm, and Adam.',
      te: 'ఈ పత్రం ఆధునిక న్యూరల్ నెట్‌వర్క్‌ల పునాదులను — సింగిల్ పెర్సెప్ట్రాన్ మరియు యాక్టివేషన్ ఫంక్షన్ల నుండి బ్యాక్‌ప్రొపగేషన్, CNN ఫీచర్ సంగ్రహణ మరియు Dropout, BatchNorm, Adam వంటి ఆప్టిమైజేషన్ పద్ధతుల వరకు వివరిస్తుంది.',
    },
    detailed: {
      en: 'Neural networks compose linear transformations with non-linear activations to approximate complex functions. Chapter 1 motivates why non-linearity (ReLU, GELU, Sigmoid) breaks linear collapse. Chapter 2 derives backpropagation via the chain rule and highlights vanishing/exploding gradient hazards in deep graphs. Chapter 3 introduces convolutional filters, stride, padding, and pooling for translation-invariant visual learning. Chapter 4 unifies training stability using L2 weight decay, dropout regularization, batch normalization, and adaptive momentum optimizers (RMSProp, Adam).',
      te: 'న్యూరల్ నెట్‌వర్క్‌లు సంక్లిష్ట ఫంక్షన్లను అంచనా వేయడానికి లీనియర్ ట్రాన్స్‌ఫర్మేషన్లను నాన్-లీనియర్ యాక్టివేషన్లతో కలుపుతాయి. అధ్యాయం 1 ReLU, GELU, Sigmoid ప్రాముఖ్యతను వివరిస్తుంది. అధ్యాయం 2 చెయిన్ రూల్ ద్వారా బ్యాక్‌ప్రొపగేషన్‌ను మరియు వానిషింగ్/ఎక్స్‌ప్లోడింగ్ గ్రేడియంట్ సమస్యలను చూపుతుంది. అధ్యాయం 3 CNN ఫిల్టర్లు మరియు పూలింగ్‌ను పరిచయం చేస్తుంది. అధ్యాయం 4 L2, డ్రాప్‌అవుట్, బ్యాచ్ నార్మలైజేషన్ మరియు Adam ఆప్టిమైజర్‌తో శిక్షణ స్థిరత్వాన్ని సమీక్షిస్తుంది.',
    },
    chapters: [
      {
        id: 'ch1',
        title: 'Ch 1 · Perceptrons & Activation Functions',
        pages: '1–18',
        summary: {
          en: 'Introduces linear decision boundaries, XOR limitations, and non-linear activations enabling universal function approximation.',
          te: 'లీనియర్ నిర్ణయ సరిహద్దులు, XOR పరిమితులు మరియు నాన్-లీనియర్ యాక్టివేషన్ ఫంక్షన్లను పరిచయం చేస్తుంది.',
        },
      },
      {
        id: 'ch2',
        title: 'Ch 2 · Backpropagation & Gradient Descent',
        pages: '19–42',
        summary: {
          en: 'Derives reverse-mode autodiff via the chain rule, comparing SGD, Momentum, and Adam convergence profiles.',
          te: 'చెయిన్ రూల్ ద్వారా రివర్స్-మోడ్ గ్రేడియంట్ లెక్కింపు మరియు SGD, Momentum, Adam పోలికలను వివరిస్తుంది.',
        },
      },
      {
        id: 'ch3',
        title: 'Ch 3 · Convolutional Neural Networks',
        pages: '43–64',
        summary: {
          en: 'Explains local receptive fields, weight sharing, feature maps, pooling, and residual skip connections.',
          te: 'స్థానిక రిసెప్టివ్ ఫీల్డ్స్, వెయిట్ షేరింగ్, ఫీచర్ మ్యాప్స్, పూలింగ్ మరియు రెసిడ్యువల్ కనెక్షన్లను వివరిస్తుంది.',
        },
      },
      {
        id: 'ch4',
        title: 'Ch 4 · Regularization & Optimization',
        pages: '65–86',
        summary: {
          en: 'Covers bias-variance trade-off, dropout masks, early stopping, L1/L2 penalties, and batch normalization.',
          te: 'బయాస్-వేరియన్స్ సమతుల్యం, డ్రాప్‌అవుట్, ఎర్లీ స్టాపింగ్, L1/L2 మరియు బ్యాచ్ నార్మలైజేషన్‌ను వివరిస్తుంది.',
        },
      },
    ],
    importantPoints: {
      en: [
        'Without non-linear activation functions, stacking arbitrarily many layers collapses to a single linear matrix.',
        'Backpropagation reuses intermediate forward-pass activations to compute all weight gradients in O(1) backward sweeps.',
        'Sigmoid derivatives peak at 0.25, directly driving vanishing gradients across deep networks.',
        'CNN parameter sharing cuts weight count dramatically compared to fully connected layers on images.',
        'Dropout is active only during training; inference uses scaled/expected activations.',
      ],
      te: [
        'నాన్-లీనియర్ యాక్టివేషన్ లేకపోతే ఎన్ని లేయర్లు కలిపినా ఒకే లీనియర్ ట్రాన్స్‌ఫర్మేషన్‌గా మిగిలిపోతుంది.',
        'బ్యాక్‌ప్రొపగేషన్ ఫార్వర్డ్ పాస్ విలువలను తిరిగి ఉపయోగించి గ్రేడియంట్లను సమర్థవంతంగా లెక్కిస్తుంది.',
        'సిగ్మాయిడ్ డెరివేటివ్ గరిష్టంగా 0.25 మాత్రమే ఉండటం వానిషింగ్ గ్రేడియంట్‌కు ప్రధాన కారణం.',
        'CNN వెయిట్ షేరింగ్ ద్వారా ఇమేజ్ డేటాపై పారామీటర్ల సంఖ్య భారీగా తగ్గుతుంది.',
        'డ్రాప్‌అవుట్ శిక్షణ సమయంలో మాత్రమే సక్రియంగా ఉంటుంది.',
      ],
    },
    examNotes: {
      terms: [
        { term: 'Chain Rule', detail: '∂L/∂w = (∂L/∂y)(∂y/∂z)(∂z/∂w) — foundation of reverse-mode backpropagation.' },
        { term: 'ReLU', detail: 'f(x) = max(0, x) — avoids vanishing gradients for x > 0 and computes cheaply.' },
        { term: 'BatchNorm', detail: 'Normalizes layer activations per mini-batch using learnable γ, β parameters.' },
      ],
      questions: [
        'Derive the backpropagation weight update rule for a two-layer MLP with MSE loss.',
        'Explain why ReLU and residual connections mitigate vanishing gradients.',
        'Compare max pooling vs strided convolutions in modern CNN architectures.',
      ],
    },
  },
  'doc-os-02': {
    documentId: 'doc-os-02',
    title: 'Operating Systems Concepts',
    short: {
      en: 'Covers CPU scheduling trade-offs, deadlock prevention/avoidance (Banker’s algorithm), mutex/semaphore synchronization, and virtual memory paging with LRU/Clock replacement policies.',
      te: 'CPU షెడ్యూలింగ్ లాభనష్టాలు, డెడ్‌లాక్ నివారణ (బ్యాంకర్ అల్గారిథమ్), మ్యూటెక్స్/సెమాఫోర్ సింక్రొనైజేషన్ మరియు LRU/Clock వర్చువల్ మెమరీ పేజింగ్‌ను వివరిస్తుంది.',
    },
    detailed: {
      en: 'Operating Systems balance fairness, responsiveness, and throughput across constrained CPU and memory resources. Chapter 1 compares FCFS, SJF, Round Robin, and MLFQ scheduling. Chapter 2 examines the four Coffman conditions for deadlock and Banker’s safe-state verification. Chapter 3 details page tables, TLB caching, demand paging, Belady’s anomaly in FIFO, and working-set mitigation for thrashing.',
      te: 'ఆపరేటింగ్ సిస్టమ్స్ CPU మరియు మెమరీ వనరులను న్యాయం, వేగం మరియు థ్రూపుట్ మధ్య సమతుల్యం చేస్తాయి. అధ్యాయం 1 FCFS, SJF, Round Robin మరియు MLFQను పోల్చుతుంది. అధ్యాయం 2 డెడ్‌లాక్ కోసం నాలుగు Coffman షరతులను మరియు Banker అల్గారిథమ్‌ను వివరిస్తుంది. అధ్యాయం 3 పేజ్ టేబుల్స్, TLB, డిమాండ్ పేజింగ్ మరియు థ్రాషింగ్ నివారణను కవర్ చేస్తుంది.',
    },
    chapters: [
      {
        id: 'ch1',
        title: 'Ch 1 · Process Scheduling Algorithms',
        pages: '1–22',
        summary: {
          en: 'Analyzes turnaround time, waiting time, preemption overhead, and quantum tuning in Round Robin.',
          te: 'టర్నరౌండ్ టైమ్, వెయిటింగ్ టైమ్ మరియు Round Robin క్వాంటం ట్యూనింగ్‌ను విశ్లేషిస్తుంది.',
        },
      },
      {
        id: 'ch2',
        title: 'Ch 2 · Deadlocks & Synchronization',
        pages: '23–41',
        summary: {
          en: 'Explains race conditions, critical sections, semaphores, and Coffman’s 4 deadlock conditions.',
          te: 'రేస్ కండిషన్స్, క్రిటికల్ సెక్షన్లు, సెమాఫోర్లు మరియు డెడ్‌లాక్ యొక్క 4 షరతులను వివరిస్తుంది.',
        },
      },
      {
        id: 'ch3',
        title: 'Ch 3 · Virtual Memory & Paging',
        pages: '42–64',
        summary: {
          en: 'Compares FIFO, LRU, Clock, and Optimal replacement plus TLB hit-ratio effective access time.',
          te: 'FIFO, LRU, Clock మరియు Optimal రీప్లేస్‌మెంట్‌లతో TLB హిట్-రేషియోను పోల్చుతుంది.',
        },
      },
    ],
    importantPoints: {
      en: [
        'SJF minimizes average waiting time but risks starving long CPU bursts.',
        'All four Coffman conditions (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait) must hold for deadlock.',
        'FIFO page replacement can suffer from Belady’s anomaly; LRU and Optimal are stack algorithms immune to it.',
        'Thrashing occurs when working sets exceed physical frames, crashing CPU utilization.',
      ],
      te: [
        'SJF సగటు వెయిటింగ్ టైమ్‌ను తగ్గిస్తుంది కానీ పెద్ద ప్రాసెస్‌లకు స్టార్వేషన్ ప్రమాదం ఉంటుంది.',
        'డెడ్‌లాక్ ఏర్పడటానికి నాలుగు Coffman షరతులు ఒకేసారి ఉండాలి.',
        'FIFOలో Belady’s anomaly రావచ్చు; LRU మరియు Optimal దాని నుండి సురక్షితం.',
        'వర్కింగ్ సెట్లు ఫిజికల్ ఫ్రేమ్‌లను మించినప్పుడు థ్రాషింగ్ సంభవిస్తుంది.',
      ],
    },
    examNotes: {
      terms: [
        { term: 'EAT (Effective Access Time)', detail: 'α(t + m) + (1 − α)(t + 2m), where α is TLB hit ratio.' },
        { term: 'Banker’s Algorithm', detail: 'Checks if a safe execution sequence exists before granting resources.' },
        { term: 'Thrashing', detail: 'Excessive paging I/O when multiprogramming exceeds memory capacity.' },
      ],
      questions: [
        'Compute page faults for a reference string under FIFO, LRU, and Optimal with 3 frames.',
        'State the four Coffman conditions and show one way to break each condition.',
        'Calculate Effective Access Time given a 95% TLB hit rate.',
      ],
    },
  },
  'doc-nlp-04': {
    documentId: 'doc-nlp-04',
    title: 'Natural Language Processing & Transformers',
    short: {
      en: 'Explores subword tokenization, dense embeddings, RNN/LSTM limitations, Transformer self-attention, and modern multilingual RAG retrieval pipelines.',
      te: 'సబ్‌వర్డ్ టోకెనైజేషన్, డెన్స్ ఎంబెడ్డింగ్స్, RNN/LSTM పరిమితులు, ట్రాన్స్‌ఫార్మర్ సెల్ఫ్-అటెన్షన్ మరియు ఆధునిక బహుభాషా RAG పైప్‌లైన్లను అన్వేషిస్తుంది.',
    },
    detailed: {
      en: 'From static word vectors to contextual Transformers, this document explains why parallel self-attention outperforms sequential recurrence on long-range NLP tasks. Scaling dot-product scores by √dk prevents softmax saturation. The final chapter bridges dense vector retrieval (FAISS) with multilingual embeddings for grounded, citation-first generation.',
      te: 'స్టాటిక్ వర్డ్ వెక్టర్ల నుండి కాంటెక్స్ట్-అవేర్ ట్రాన్స్‌ఫార్మర్ల వరకు, ఈ పత్రం పొడవైన NLP పనులపై సమాంతర సెల్ఫ్-అటెన్షన్ ఎందుకు మెరుగ్గా పనిచేస్తుందో వివరిస్తుంది. √dk స్కేలింగ్ సాఫ్ట్‌మ్యాక్స్ సాచురేషన్‌ను నివారిస్తుంది. చివరి అధ్యాయం FAISS వెక్టార్ రిట్రీవల్‌ను బహుభాషా ఎంబెడ్డింగ్స్‌తో కలుపుతుంది.',
    },
    chapters: [
      {
        id: 'ch1',
        title: 'Ch 1 · Tokenization & Word Embeddings',
        pages: '1–28',
        summary: {
          en: 'Covers BPE/SentencePiece tokenization and semantic similarity via cosine distance.',
          te: 'BPE/SentencePiece టోకెనైజేషన్ మరియు కోసైన్ డిస్టెన్స్ ద్వారా సెమాంటిక్ పోలికను వివరిస్తుంది.',
        },
      },
      {
        id: 'ch2',
        title: 'Ch 2 · RNNs, LSTMs & Seq2Seq',
        pages: '29–58',
        summary: {
          en: 'Shows how gating mechanisms preserve context across long sequences yet bottleneck parallel training.',
          te: 'గేటింగ్ మెకానిజమ్‌లు సందర్భాన్ని ఎలా నిల్వ చేస్తాయో మరియు వాటి సమాంతర శిక్షణ పరిమితులను చూపుతుంది.',
        },
      },
      {
        id: 'ch3',
        title: 'Ch 3 · Self-Attention & Transformers',
        pages: '59–88',
        summary: {
          en: 'Breaks down Q/K/V projections, positional encoding, multi-head attention, and encoder-decoder stacks.',
          te: 'Q/K/V ప్రొజెక్షన్లు, పొజిషనల్ ఎన్‌కోడింగ్ మరియు మల్టీ-హెడ్ అటెన్షన్‌ను వివరిస్తుంది.',
        },
      },
      {
        id: 'ch4',
        title: 'Ch 4 · RAG & Multilingual Retrieval',
        pages: '89–112',
        summary: {
          en: 'Explains chunking, FAISS similarity search, grounding prompts, and cross-lingual English/Telugu retrieval.',
          te: 'చంకింగ్, FAISS సెర్చ్ మరియు ఇంగ్లీష్/తెలుగు క్రాస్-లింగ్యువల్ రిట్రీవల్‌ను వివరిస్తుంది.',
        },
      },
    ],
    importantPoints: {
      en: [
        'Self-attention processes all tokens in parallel with O(1) sequential path length.',
        'Dividing dot products by √dk prevents vanishing softmax gradients for large embedding dimensions.',
        'Positional encodings inject token order because attention is otherwise permutation-invariant.',
        'RAG minimizes LLM hallucination by conditioning responses on retrieved, page-cited chunks.',
      ],
      te: [
        'సెల్ఫ్-అటెన్షన్ అన్ని టోకెన్‌లను సమాంతరంగా ప్రాసెస్ చేస్తుంది.',
        '√dkతో భాగించడం వలన పెద్ద డైమెన్షన్లలో వానిషింగ్ సాఫ్ట్‌మ్యాక్స్ గ్రేడియంట్లు తగ్గుతాయి.',
        'అటెన్షన్‌కు క్రమం తెలియదు కాబట్టి పొజిషనల్ ఎన్‌కోడింగ్ అవసరం.',
        'RAG రిట్రీవ్ చేసిన మూల ఆధారిత భాగాలతో హాలూసినేషన్లను తగ్గిస్తుంది.',
      ],
    },
    examNotes: {
      terms: [
        { term: 'Attention(Q,K,V)', detail: 'softmax((QKᵀ) / √dk) V — core scaled dot-product attention equation.' },
        { term: 'FAISS', detail: 'Library for fast dense vector similarity search in RAG pipelines.' },
        { term: 'BPE', detail: 'Byte-Pair Encoding subword algorithm balancing vocabulary size and OOV handling.' },
      ],
      questions: [
        'Why is positional encoding required in Transformer encoders?',
        'Derive why scaling by √dk stabilizes softmax variance.',
        'Outline the end-to-end architecture of a multilingual RAG assistant.',
      ],
    },
  },
};
