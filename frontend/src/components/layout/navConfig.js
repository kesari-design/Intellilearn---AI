import {
  BarChart3,
  Bookmark,
  BookOpenText,
  BriefcaseBusiness,
  CalendarClock,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  MessageSquareText,
  Mic,
  Network,
  NotebookPen,
  Settings,
  ShieldCheck,
} from 'lucide-react';

export const navGroups = [
  {
    id: 'main',
    labelKey: 'dashboard.navGroupMain',
    items: [
      { path: '/app/dashboard', labelKey: 'nav.overview', icon: LayoutDashboard },
      { path: '/app/documents', labelKey: 'nav.documents', icon: FileText },
      { path: '/app/chat', labelKey: 'nav.chat', icon: MessageSquareText },
    ],
  },
  {
    id: 'tools',
    labelKey: 'dashboard.navGroupTools',
    items: [
      { path: '/app/summaries', labelKey: 'nav.summaries', icon: BookOpenText },
      { path: '/app/revision-notes', labelKey: 'nav.revisionNotes', icon: NotebookPen },
      { path: '/app/flashcards', labelKey: 'nav.flashcards', icon: Layers },
      { path: '/app/quizzes', labelKey: 'nav.quizzes', icon: GraduationCap },
      { path: '/app/interview-prep', labelKey: 'nav.interviewPrep', icon: BriefcaseBusiness },
      { path: '/app/knowledge-map', labelKey: 'nav.knowledgeMap', icon: Network },
      { path: '/app/planner', labelKey: 'nav.planner', icon: CalendarClock },
      { path: '/app/voice-tutor', labelKey: 'nav.voiceTutor', icon: Mic },
    ],
  },
  {
    id: 'manage',
    labelKey: 'dashboard.navGroupManage',
    items: [
      { path: '/app/analytics', labelKey: 'nav.analytics', icon: BarChart3 },
      { path: '/app/bookmarks', labelKey: 'nav.bookmarks', icon: Bookmark },
      { path: '/app/admin', labelKey: 'nav.adminPanel', icon: ShieldCheck, roles: ['ADMIN'] },
      { path: '/app/settings', labelKey: 'nav.settings', icon: Settings },
    ],
  },
];

export const allNavItems = navGroups.flatMap((group) => group.items);
