import { useState } from 'react';
import {
  Bell,
  Database,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  User,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Avatar, Badge, Button, Card, Input, ToggleSwitch } from '../../components/ui';
import { PageHeader, PrototypeBadge } from '../../components/common/SharedWidgets';
import { GeminiApiKeySection } from '../../components/settings/GeminiApiKeySection';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';
import { resetPrototypeDocuments } from '../../services/documentService';
import { resetPrototypeFlashcards } from '../../services/learningService';
import { cn } from '../../utils/classNames';

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.fullName || 'Kesari');
  const [email] = useState(user?.email || 'kesari@gmail.com');
  const [department, setDepartment] = useLocalStorage(
    'intellilearn_profile_dept',
    'Computer Science & AI'
  );
  const [semester, setSemester] = useLocalStorage('intellilearn_profile_sem', 'Semester 8');

  const [prefs, setPrefs] = useLocalStorage('intellilearn_ai_prefs', {
    defaultAiLang: 'en',
    alwaysCite: true,
    streamReplies: true,
    notifDaily: true,
    notifQuiz: true,
    notifStreak: true,
  });

  const handleSaveProfile = (event) => {
    event.preventDefault();
    toast.success(t('settings.profileSaved'));
  };

  const handleResetDemoData = () => {
    resetPrototypeDocuments();
    resetPrototypeFlashcards();
    window.localStorage.removeItem('intellilearn_proto_conversations');
    window.localStorage.removeItem('intellilearn_proto_planner');
    window.localStorage.removeItem('intellilearn_proto_bookmarks');
    toast.success(t('settings.resetDemoDone'));
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
        <PageHeader
          title={t('settings.pageTitle')}
          subtitle={t('settings.pageSubtitle')}
        />

        {/* Profile */}
        <Card padding="lg" className="space-y-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <User className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold text-ink">{t('settings.profileSection')}</h2>
          </div>

          <div className="flex items-center gap-4">
            <Avatar name={fullName} size="lg" />
            <div>
              <p className="text-sm font-semibold text-ink">{fullName}</p>
              <p className="font-mono text-xs text-ink-muted">{email}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('settings.fullNameLabel')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label={t('settings.emailLabel')}
              value={email}
              disabled
            />
            <Input
              label={t('settings.departmentLabel')}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
            <Input
              label={t('settings.semesterLabel')}
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            />
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" variant="primary" leftIcon={Save}>
                {t('settings.saveProfileBtn')}
              </Button>
            </div>
          </form>
        </Card>

        {/* Gemini API Key Management (Students only — hidden for Admin) */}
        <GeminiApiKeySection />

        {/* Appearance & Language */}
        <Card padding="lg" className="space-y-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Palette className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold text-ink">{t('settings.appearanceSection')}</h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.themeLabel')}</p>
              <p className="text-xs text-ink-muted">{t('settings.themeHint')}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { value: 'light', label: t('common.lightMode') },
                { value: 'dark', label: t('common.darkMode') },
                { value: 'system', label: t('common.systemMode') },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-semibold transition-smooth',
                    theme === opt.value
                      ? 'border-primary bg-primary text-white'
                      : 'border-line bg-surface text-ink-secondary hover:text-ink'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.langLabel')}</p>
              <p className="text-xs text-ink-muted">{t('settings.langHint')}</p>
            </div>
            <div className="flex gap-1.5">
              {[
                { value: 'en', label: t('common.english') },
                { value: 'te', label: t('common.telugu') },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLang(opt.value)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-smooth',
                    lang === opt.value
                      ? 'border-primary bg-primary text-white'
                      : 'border-line bg-surface text-ink-secondary hover:text-ink'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* AI Preferences */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold text-ink">{t('settings.aiSection')}</h2>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.alwaysCite')}</p>
              <p className="text-xs text-ink-muted">{t('settings.alwaysCiteHint')}</p>
            </div>
            <ToggleSwitch
              checked={prefs.alwaysCite}
              onChange={(val) => setPrefs((p) => ({ ...p, alwaysCite: val }))}
              label={t('settings.alwaysCite')}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.streamReplies')}</p>
              <p className="text-xs text-ink-muted">{t('settings.streamRepliesHint')}</p>
            </div>
            <ToggleSwitch
              checked={prefs.streamReplies}
              onChange={(val) => setPrefs((p) => ({ ...p, streamReplies: val }))}
              label={t('settings.streamReplies')}
            />
          </div>
        </Card>

        {/* Notifications */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold text-ink">{t('settings.notifSection')}</h2>
          </div>

          {[
            { key: 'notifDaily', label: t('settings.notifDaily') },
            { key: 'notifQuiz', label: t('settings.notifQuiz') },
            { key: 'notifStreak', label: t('settings.notifStreak') },
          ].map((item, idx) => (
            <div
              key={item.key}
              className={cn(
                'flex items-center justify-between gap-4',
                idx > 0 && 'border-t border-line pt-4'
              )}
            >
              <span className="text-sm font-medium text-ink">{item.label}</span>
              <ToggleSwitch
                checked={prefs[item.key]}
                onChange={(val) => setPrefs((p) => ({ ...p, [item.key]: val }))}
                label={item.label}
              />
            </div>
          ))}
        </Card>

        {/* Data & Mode */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              <h2 className="text-base font-semibold text-ink">{t('settings.dataSection')}</h2>
            </div>
            {USE_PROTOTYPE_DATA ? <PrototypeBadge /> : <Badge tone="success">Live</Badge>}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.dataModeLabel')}</p>
              <p className="text-xs text-ink-muted">
                {USE_PROTOTYPE_DATA ? t('settings.dataModeProto') : t('settings.dataModeLive')}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={RotateCcw}
              onClick={handleResetDemoData}
            >
              {t('settings.resetDemoBtn')}
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
