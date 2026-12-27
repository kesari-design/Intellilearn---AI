import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, EmptyState, Input, ProgressBar } from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  createPlannerTask,
  deletePlannerTask,
  listPlannerTasks,
  readPlannerTasks,
  updatePlannerTask,
} from '../../services/analyticsService';
import { cn } from '../../utils/classNames';

export default function StudyPlannerPage() {
  const { t } = useLanguage();
  const toast = useToast();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [tasks, setTasks] = useState(() => readPlannerTasks());
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Artificial Intelligence');
  const [time, setTime] = useState('16:00');
  const [type, setType] = useState('study');

  useEffect(() => {
    let mounted = true;
    listPlannerTasks()
      .then((items) => {
        if (mounted && Array.isArray(items)) setTasks(items);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const todayDate = new Date();
  const year = todayDate.getFullYear();
  const month = todayDate.getMonth();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
    todayDate
  );

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [year, month]);

  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((task) => {
      if (!map[task.date]) map[task.date] = [];
      map[task.date].push(task);
    });
    return map;
  }, [tasks]);

  const dayTasks = useMemo(() => {
    return (tasksByDate[selectedDate] || []).sort((a, b) => a.time.localeCompare(b.time));
  }, [tasksByDate, selectedDate]);

  const completedToday = dayTasks.filter((tk) => tk.completed).length;
  const dailyPct = dayTasks.length > 0 ? Math.round((completedToday / dayTasks.length) * 100) : 0;
  const totalMinutesDay = dayTasks.reduce((acc, tk) => acc + (tk.durationMin || 30), 0);

  const handleAddTask = async (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      subject: subject.trim() || 'General',
      date: selectedDate,
      time,
      type,
      durationMin: type === 'quiz' ? 20 : 45,
      completed: false,
    };
    try {
      const created = await createPlannerTask(payload);
      setTasks((prev) => [...prev, created]);
      setTitle('');
      toast.success(t('planner.taskAdded'));
    } catch {
      toast.error(t('states.errorDescription'));
    }
  };

  const toggleComplete = async (taskId) => {
    const target = tasks.find((tk) => tk.id === taskId);
    if (!target) return;
    const nextVal = !target.completed;
    setTasks((prev) => prev.map((tk) => (tk.id === taskId ? { ...tk, completed: nextVal } : tk)));
    try {
      await updatePlannerTask(taskId, { completed: nextVal });
    } catch {
      setTasks((prev) => prev.map((tk) => (tk.id === taskId ? { ...tk, completed: target.completed } : tk)));
      toast.error(t('states.errorDescription'));
    }
  };

  const deleteTask = async (taskId) => {
    const prevTasks = tasks;
    setTasks((prev) => prev.filter((tk) => tk.id !== taskId));
    try {
      await deletePlannerTask(taskId);
      toast.info(t('planner.taskDeleted'));
    } catch {
      setTasks(prevTasks);
      toast.error(t('states.errorDescription'));
    }
  };

  const weekdays = t('planner.weekdays').split(',');

  const typeBadge = (taskType) => {
    if (taskType === 'revision') return <Badge tone="accent" icon={Bell}>{t('planner.typeRevision')}</Badge>;
    if (taskType === 'quiz') return <Badge tone="secondary">{t('planner.typeQuiz')}</Badge>;
    return <Badge tone="primary">{t('planner.typeStudy')}</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('planner.pageTitle')}
          subtitle={t('planner.pageSubtitle')}
          actions={
            <Button variant="secondary" size="sm" onClick={() => setSelectedDate(todayIso)}>
              {t('planner.todayBtn')}
            </Button>
          }
        />

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Calendar + Daily Goals */}
          <div className="space-y-6 lg:col-span-5">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-base font-semibold text-ink">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  {monthLabel}
                </h2>
                <Badge tone="neutral">{selectedDate}</Badge>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-ink-muted">
                {weekdays.map((wd) => (
                  <span key={wd} className="py-1">{wd}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell) return <span key={`empty-${idx}`} />;
                  const isSelected = cell.iso === selectedDate;
                  const isToday = cell.iso === todayIso;
                  const count = tasksByDate[cell.iso]?.length || 0;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso)}
                      className={cn(
                        'relative flex h-10 flex-col items-center justify-center rounded-control text-xs font-medium transition-smooth',
                        isSelected
                          ? 'bg-primary text-white shadow-sm'
                          : isToday
                            ? 'border border-primary/40 bg-primary-soft text-primary'
                            : 'hover:bg-subtle text-ink'
                      )}
                    >
                      <span>{cell.day}</span>
                      {count > 0 ? (
                        <span
                          className={cn(
                            'mt-0.5 h-1.5 w-1.5 rounded-full',
                            isSelected ? 'bg-white' : 'bg-primary'
                          )}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">{t('planner.dailyGoalsTitle')}</h2>
                <span className="font-mono text-xs text-ink-muted">
                  {completedToday}/{dayTasks.length} {t('planner.goalsCompleted')}
                </span>
              </div>
              <ProgressBar value={dailyPct} showValue tone="success" />
              <div className="flex items-center justify-between rounded-control bg-subtle/60 px-3.5 py-2.5 text-xs">
                <span className="text-ink-secondary">{t('planner.goalMinutes')}</span>
                <span className="font-mono font-semibold text-ink">
                  {totalMinutesDay} {t('planner.minutesUnit')}
                </span>
              </div>
            </Card>
          </div>

          {/* Right Column: Add Task + Day Schedule */}
          <div className="space-y-6 lg:col-span-7">
            <Card padding="lg" className="space-y-4">
              <h2 className="text-base font-semibold text-ink">{t('planner.addTaskTitle')}</h2>
              <form onSubmit={handleAddTask} className="grid gap-3 sm:grid-cols-2">
                <Input
                  label={t('planner.taskTitleLabel')}
                  placeholder={t('planner.taskTitlePlaceholder')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  containerClassName="sm:col-span-2"
                />
                <Input
                  label={t('planner.taskSubjectLabel')}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label={t('planner.taskTimeLabel')}
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                  <label className="space-y-1.5 text-sm font-medium text-ink">
                    <span>{t('planner.taskTypeLabel')}</span>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="h-10 w-full rounded-control border border-line bg-surface px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="study">{t('planner.typeStudy')}</option>
                      <option value="revision">{t('planner.typeRevision')}</option>
                      <option value="quiz">{t('planner.typeQuiz')}</option>
                    </select>
                  </label>
                </div>
                <div className="sm:col-span-2 flex justify-end pt-1">
                  <Button type="submit" variant="primary" leftIcon={Plus} disabled={!title.trim()}>
                    {t('planner.addBtn')}
                  </Button>
                </div>
              </form>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">{t('planner.scheduleTitle')}</h2>
                <Badge tone="neutral">{selectedDate}</Badge>
              </div>

              {dayTasks.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title={t('planner.noTasksDay')}
                  description={t('planner.addTaskTitle')}
                />
              ) : (
                <div className="space-y-2.5">
                  {dayTasks.map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        'flex items-start justify-between gap-3 rounded-card border p-3.5 transition-smooth',
                        task.completed
                          ? 'border-line bg-subtle/40 opacity-75'
                          : 'border-line bg-canvas/70 hover:border-line-strong'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleComplete(task.id)}
                        aria-label={t('planner.markComplete')}
                        className="mt-0.5 shrink-0 text-primary"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-success" />
                        ) : (
                          <Circle className="h-5 w-5 text-ink-muted hover:text-primary" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p
                          className={cn(
                            'text-sm font-semibold',
                            task.completed ? 'line-through text-ink-muted' : 'text-ink'
                          )}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="h-3 w-3" /> {task.time} · {task.durationMin}m
                          </span>
                          <span>{task.subject}</span>
                          {typeBadge(task.type)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label={t('common.delete')}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger transition-smooth"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
