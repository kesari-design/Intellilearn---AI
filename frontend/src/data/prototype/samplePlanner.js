/**
 * Isolated prototype study planner tasks & daily goals.
 */

const todayIso = new Date().toISOString().slice(0, 10);
const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const samplePlannerTasks = [
  {
    id: 'task-1',
    title: 'Revise Ch 2: Backpropagation & Vanishing Gradients',
    subject: 'Artificial Intelligence',
    date: todayIso,
    time: '09:30',
    type: 'revision',
    durationMin: 45,
    completed: true,
  },
  {
    id: 'task-2',
    title: 'Complete 10-question Mixed Quiz on Transformers',
    subject: 'Artificial Intelligence',
    date: todayIso,
    time: '14:00',
    type: 'quiz',
    durationMin: 20,
    completed: false,
  },
  {
    id: 'task-3',
    title: 'Read Virtual Memory & LRU Paging (pp. 42–64)',
    subject: 'Computer Science',
    date: todayIso,
    time: '18:30',
    type: 'study',
    durationMin: 60,
    completed: false,
  },
  {
    id: 'task-4',
    title: 'Practice 15 Flashcards: Deadlocks & Coffman Conditions',
    subject: 'Computer Science',
    date: addDays(1),
    time: '10:00',
    type: 'revision',
    durationMin: 25,
    completed: false,
  },
  {
    id: 'task-5',
    title: 'Summarize DBMS BCNF vs 3NF Notes',
    subject: 'Database Systems',
    date: addDays(2),
    time: '16:00',
    type: 'study',
    durationMin: 40,
    completed: false,
  },
];
