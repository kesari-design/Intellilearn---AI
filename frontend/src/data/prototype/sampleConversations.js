/**
 * Isolated prototype chat conversations, suggested prompts & RAG-style citation pools.
 * Live LangChain + Gemini + FAISS responses replace this in Phase 8.
 */

export const suggestedQuestionsByLang = {
  en: [
    'Explain backpropagation step by step with a page reference.',
    'Compare LRU and Clock page replacement algorithms.',
    'How does scaled dot-product attention stabilize gradients?',
    'Summarize the key difference between 3NF and BCNF.',
  ],
  te: [
    'పేజీ రిఫరెన్స్‌తో బ్యాక్‌ప్రొపగేషన్‌ను దశల వారీగా వివరించండి.',
    'LRU మరియు Clock పేజ్ రీప్లేస్‌మెంట్ అల్గారిథమ్‌లను పోల్చండి.',
    'స్కేల్డ్ డాట్-ప్రొడక్ట్ అటెన్షన్ గ్రేడియంట్‌లను ఎలా స్థిరపరుస్తుంది?',
    '3NF మరియు BCNF మధ్య ప్రధాన తేడాను సంక్షిప్తంగా చెప్పండి.',
  ],
};

export const sampleConversations = [
  {
    id: 'conv-dl-01',
    title: 'Backpropagation & Vanishing Gradients',
    docIds: ['doc-dl-01', 'doc-nlp-04'],
    updatedAt: '2026-12-24T11:30:00Z',
    language: 'en',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'Explain backpropagation in simple terms and why vanishing gradients happen.',
        timestamp: '2026-12-24T11:28:00Z',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        language: 'en',
        content:
          'Backpropagation is the algorithm neural networks use to learn from mistakes. First, a forward pass computes a prediction and measures loss. Then, the chain rule propagates error gradients backward from the output layer to every hidden layer so gradient descent knows how much to nudge each weight.\n\nVanishing gradients happen when activation functions like sigmoid or tanh squash large inputs into flat regions whose derivatives are close to 0. Multiplying many small derivatives together across deep layers shrinks the gradient exponentially, slowing or halting learning in earlier layers.\n\nPractical fixes covered in your notes include switching to ReLU activations, applying careful weight initialization, and adding batch normalization.',
        timestamp: '2026-12-24T11:28:18Z',
        citations: [
          {
            id: 'cit-1',
            docId: 'doc-dl-01',
            docTitle: 'Deep Learning & Neural Networks',
            page: 24,
            chapter: 'Ch 2',
            excerpt:
              'Applying the chain rule recursively from the loss layer backward produces exact partial derivatives ∂L/∂w for every weight without redundant forward passes.',
          },
          {
            id: 'cit-2',
            docId: 'doc-dl-01',
            docTitle: 'Deep Learning & Neural Networks',
            page: 31,
            chapter: 'Ch 2',
            excerpt:
              'Sigmoid derivatives peak at 0.25; across k deep layers, backpropagated signals decay proportionally to (0.25)^k, motivating ReLU and residual connections.',
          },
        ],
        followUps: [
          'How does batch normalization help stabilize training?',
          'Compare ReLU, Leaky ReLU, and GELU in one table.',
          'Quiz me on Chapter 2 concepts.',
        ],
      },
    ],
  },
  {
    id: 'conv-os-02',
    title: 'Virtual Memory & LRU Paging',
    docIds: ['doc-os-02'],
    updatedAt: '2026-12-23T16:10:00Z',
    language: 'en',
    messages: [
      {
        id: 'msg-3',
        role: 'user',
        content: 'What causes thrashing in virtual memory and how can OS mitigate it?',
        timestamp: '2026-12-23T16:08:00Z',
      },
      {
        id: 'msg-4',
        role: 'assistant',
        language: 'en',
        content:
          'Thrashing occurs when a system spends more time swapping memory pages between RAM and disk than executing actual process instructions. It typically begins when the combined working sets of active processes exceed available physical frames.\n\nYour Operating Systems notes highlight two classic mitigation strategies:\n• Working-Set Model: Track each process’s recently referenced pages over a sliding window Δ and suspend processes if total demand exceeds RAM.\n• Page-Fault Frequency (PFF): Monitor fault rates per process, allocating extra frames when faults exceed an upper threshold and reclaiming frames below a lower threshold.',
        timestamp: '2026-12-23T16:08:20Z',
        citations: [
          {
            id: 'cit-3',
            docId: 'doc-os-02',
            docTitle: 'Operating Systems Concepts',
            page: 53,
            chapter: 'Ch 3',
            excerpt:
              'When CPU utilization drops sharply alongside spiking swap I/O, the operating system enters thrashing and must reduce the degree of multiprogramming.',
          },
        ],
        followUps: [
          'Explain Belady’s anomaly with FIFO page replacement.',
          'Create 3 flashcards from Virtual Memory.',
        ],
      },
    ],
  },
];

export const prototypeResponseTemplates = {
  en: {
    backprop:
      'Based on your selected documents, backpropagation computes gradients in two stages:\n\n1. Forward pass: Inputs flow through weighted layers and activation functions to produce a prediction and loss value.\n2. Backward pass: Using the chain rule of calculus, the sensitivity of the loss with respect to each weight is propagated backward layer by layer.\n\nOptimizers like SGD or Adam then update weights in the opposite direction of those gradients to reduce loss iteratively.',
    attention:
      'Scaled dot-product attention maps each query (Q) against all keys (K) to score contextual relevance, divides by √dk so softmax does not saturate in high dimensions, and multiplies the resulting weights by values (V).\n\nMulti-head attention runs several of these projections in parallel, allowing the Transformer to attend simultaneously to syntax, semantics, and long-range dependencies.',
    paging:
      'LRU (Least Recently Used) evicts the page that has gone unused for the longest duration, approximating optimal replacement but requiring timestamp/stack hardware support.\n\nThe Clock (Second-Chance) algorithm approximates LRU efficiently using a circular buffer and a single reference bit per frame, making it widely favored in practical OS kernels.',
    dbms:
      'Both 3NF and BCNF remove transitive dependencies, yet BCNF is strictly stronger:\n• 3NF allows a non-trivial dependency X → A if X is a superkey OR A is a prime attribute (part of a candidate key).\n• BCNF requires X to be a superkey for every non-trivial dependency X → Y.\n\nWhen BCNF breaks dependency preservation, databases often fall back to 3NF.',
    default:
      'From the context of your selected study materials, the core concept breaks down into three key takeaways:\n\n• Definition & Motivation: Establishes why this mechanism solves bottlenecks present in simpler baseline approaches.\n• Core Workflow: Organizes computation into clean, verifiable stages aligned with the chapter progression in your PDF.\n• Exam Tip: Always highlight assumptions, trade-offs, and complexity when comparing alternative methods.',
  },
  te: {
    backprop:
      'మీరు ఎంచుకున్న పత్రాల ప్రకారం, బ్యాక్‌ప్రొపగేషన్ రెండు దశలలో గ్రేడియంట్లను లెక్కిస్తుంది:\n\n1. ఫార్వర్డ్ పాస్: ఇన్‌పుట్‌లు వెయిట్ లేయర్లు మరియు యాక్టివేషన్ ఫంక్షన్ల ద్వారా వెళ్లి అంచనా మరియు లాస్ విలువను ఇస్తాయి.\n2. బ్యాక్‌వర్డ్ పాస్: చెయిన్ రూల్ ఉపయోగించి ప్రతి వెయిట్‌కు సంబంధించిన లాస్ డెరివేటివ్‌లు అవుట్‌పుట్ నుండి హిడెన్ లేయర్లకు వెనుకకు పంపబడతాయి.\n\nతర్వాత SGD లేదా Adam వంటి ఆప్టిమైజర్లు లాస్ తగ్గించేలా వెయిట్లను అప్‌డేట్ చేస్తాయి.',
    attention:
      'స్కేల్డ్ డాట్-ప్రొడక్ట్ అటెన్షన్ ప్రతి క్వెరీ (Q)ను కీలు (K)తో పోల్చి √dkతో భాగిస్తుంది, తద్వారా సాఫ్ట్‌మ్యాక్స్ గ్రేడియంట్లు స్థిరంగా ఉంటాయి. తర్వాత ఆ వెయిట్లను వాల్యూస్ (V)తో గుణిస్తుంది.\n\nమల్టీ-హెడ్ అటెన్షన్ దీనిని సమాంతరంగా అమలు చేసి వాక్య నిర్మాణం మరియు దీర్ఘకాలిక సందర్భ సంబంధాలను ఒకేసారి పట్టుకుంటుంది.',
    paging:
      'LRU (Least Recently Used) ఎక్కువ కాలంగా ఉపయోగించని పేజీని తొలగిస్తుంది, కానీ దీనికి అదనపు ట్రాకింగ్ ఖర్చు ఉంటుంది.\n\nClock (Second-Chance) అల్గారిథమ్ ఒక రిఫరెన్స్ బిట్ మరియు సర్క్యులర్ బఫర్‌తో LRUని తక్కువ ఓవర్‌హెడ్‌తో సమర్థవంతంగా అనుకరిస్తుంది.',
    dbms:
      '3NF మరియు BCNF రెండూ ట్రాన్సిటివ్ డిపెండెన్సీలను తొలగిస్తాయి, కానీ BCNF మరింత కఠినమైనది:\n• 3NFలో X సూపర్‌కీ అయినా లేదా A ప్రైమ్ ఆట్రిబ్యూట్ అయినా X → A అనుమతించబడుతుంది.\n• BCNFలో ప్రతి నాన్-ట్రివియల్ X → Y కోసం X తప్పనిసరిగా సూపర్‌కీ అయి ఉండాలి.',
    default:
      'మీరు ఎంచుకున్న స్టడీ మెటీరియల్ ఆధారంగా ఈ అంశాన్ని మూడు ముఖ్య భాగాలుగా అర్థం చేసుకోవచ్చు:\n\n• నిర్వచనం & అవసరం: ప్రాథమిక పద్ధతుల్లోని పరిమితులను ఈ విధానం ఎలా పరిష్కరిస్తుందో వివరిస్తుంది.\n• ప్రధాన ప్రక్రియ: మీ PDF అధ్యాయాల క్రమం ప్రకారం స్పష్టమైన దశలలో లెక్కింపు జరుగుతుంది.\n• పరీక్షా సూచన: ప్రత్యామ్నాయ పద్ధతులతో పోల్చేటప్పుడు అంచనాలు మరియు లాభనష్టాలను తప్పకుండా పేర్కొనండి.',
  },
};
