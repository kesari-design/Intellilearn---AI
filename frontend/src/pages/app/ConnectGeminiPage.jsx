import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../../components/ui';
import { Logo } from '../../components/common/Logo';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  AI_PROVIDER_CATALOG,
  detectProviderFromKey,
  getProviderMeta,
  saveAiApiKey,
  validateAiApiKey,
} from '../../services/geminiKeyService';
import { cn } from '../../utils/classNames';

export default function ConnectGeminiPage() {
  const { t } = useLanguage();
  const { user, geminiKeyStatus, setGeminiKeyStatus, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [provider, setProvider] = useState(geminiKeyStatus?.provider || 'GEMINI');
  const [manualProviderChosen, setManualProviderChosen] = useState(false);
  const [autoDetectedProvider, setAutoDetectedProvider] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(geminiKeyStatus?.model || getProviderMeta('GEMINI').defaultModel);
  const [baseUrl, setBaseUrl] = useState(geminiKeyStatus?.baseUrl || '');
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validationState, setValidationState] = useState(null); // { ok: boolean, message: string } | null
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Admins never go through student AI API key onboarding
  if (user?.role === 'ADMIN') {
    return <Navigate to="/app/admin" replace />;
  }

  const activeMeta = getProviderMeta(provider);

  const handleSelectProvider = (nextProvider) => {
    const meta = getProviderMeta(nextProvider);
    setProvider(meta.id);
    setManualProviderChosen(true);
    setModel(meta.defaultModel || '');
    if (meta.id !== 'CUSTOM') setBaseUrl('');
    setValidationState(null);
  };

  const handleKeyChange = (value) => {
    setApiKey(value);
    if (validationState) setValidationState(null);
    const detected = detectProviderFromKey(value);
    setAutoDetectedProvider(detected);
    if (detected && !manualProviderChosen && detected !== provider) {
      const meta = getProviderMeta(detected);
      setProvider(detected);
      setModel(meta.defaultModel || '');
      if (detected !== 'CUSTOM') setBaseUrl('');
    }
  };

  const validateLocalInputs = () => {
    if (!apiKey.trim()) {
      setValidationState({ ok: false, message: t('geminiKey.emptyKeyError') });
      return false;
    }
    if (provider === 'CUSTOM') {
      if (!baseUrl.trim()) {
        setValidationState({ ok: false, message: t('geminiKey.baseUrlRequired') });
        return false;
      }
      if (!baseUrl.trim().toLowerCase().startsWith('https://')) {
        setValidationState({ ok: false, message: t('geminiKey.baseUrlHttpsHint') });
        return false;
      }
      if (!model.trim()) {
        setValidationState({ ok: false, message: t('geminiKey.modelRequired') });
        return false;
      }
    }
    return true;
  };

  const handleValidate = async () => {
    if (!validateLocalInputs()) return;
    setValidating(true);
    setValidationState(null);
    try {
      const res = await validateAiApiKey({
        provider,
        apiKey: apiKey.trim(),
        model: model.trim(),
        baseUrl: baseUrl.trim(),
      });
      setValidationState({
        ok: Boolean(res?.valid),
        message:
          res?.message || (res?.valid ? t('geminiKey.validSuccess') : t('geminiKey.invalidError')),
      });
    } catch (error) {
      setValidationState({
        ok: false,
        message:
          error?.code === 'BACKEND_UNREACHABLE'
            ? t('documents.backendUnreachable')
            : error?.message || t('geminiKey.invalidError'),
      });
    } finally {
      setValidating(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!validateLocalInputs()) return;
    setSaving(true);
    setValidationState(null);
    try {
      const status = await saveAiApiKey({
        provider,
        apiKey: apiKey.trim(),
        model: model.trim(),
        baseUrl: baseUrl.trim(),
      });
      setApiKey(''); // Never retain plaintext key in memory after save
      setAutoDetectedProvider(null);
      setGeminiKeyStatus(status);
      setSavedSuccess(true);
      setValidationState({
        ok: true,
        message: status?.message || t('geminiKey.savedSuccess'),
      });
      toast.success(t('geminiKey.savedSuccess'));
    } catch (error) {
      setValidationState({
        ok: false,
        message:
          error?.code === 'BACKEND_UNREACHABLE'
            ? t('documents.backendUnreachable')
            : error?.message || t('geminiKey.saveError'),
      });
    } finally {
      setSaving(false);
    }
  };

  const isInvalidExisting = geminiKeyStatus?.status === 'invalid' && !savedSuccess;

  const providerStepKey = provider.toLowerCase();
  const steps = activeMeta.requiresBaseUrl
    ? [
        { num: '1', text: t('geminiKey.guideCustom1') },
        { num: '2', text: t('geminiKey.guideCustom2') },
        { num: '3', text: t('geminiKey.guideCustom3') },
        { num: '4', text: t('geminiKey.guideCustom4') },
      ]
    : [
        {
          num: '1',
          text: (
            <>
              {t('geminiKey.step1Prefix')}{' '}
              <a
                href={activeMeta.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-2 hover:underline"
              >
                {activeMeta.docsLabel}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </>
          ),
        },
        { num: '2', text: t(`geminiKey.guide_${providerStepKey}_2`) },
        { num: '3', text: t(`geminiKey.guide_${providerStepKey}_3`) },
        { num: '4', text: t('geminiKey.step4') },
      ];

  const savedMeta = getProviderMeta(geminiKeyStatus?.provider || provider);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo size="sm" />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              leftIcon={LogOut}
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
            >
              {t('nav.signOut')}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="space-y-6 animate-fade-up">
          {/* Title Banner */}
          <div className="space-y-2.5 text-center">
            <Badge tone="primary" icon={Sparkles} className="mx-auto">
              {t('geminiKey.badgeLabel')}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t('geminiKey.connectTitle')}
            </h1>
            <p className="mx-auto max-w-xl text-sm text-ink-secondary">
              {t('geminiKey.connectSubtitle')}
            </p>
          </div>

          {isInvalidExisting ? (
            <div
              role="alert"
              className="rounded-card border border-warning/35 bg-warning-soft px-4 py-3 text-sm text-warning"
            >
              {geminiKeyStatus?.message || t('geminiKey.invalidExistingNotice')}
            </div>
          ) : null}

          {savedSuccess ? (
            <Card padding="lg" className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold text-ink">
                  {t('geminiKey.connectedHeading')}
                </h2>
                <p className="mx-auto max-w-md text-sm text-ink-secondary">
                  {t('geminiKey.connectedBody')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <Badge tone="primary">{savedMeta.label}</Badge>
                  {geminiKeyStatus?.model ? (
                    <Badge tone="neutral">{geminiKeyStatus.model}</Badge>
                  ) : null}
                </div>
                {geminiKeyStatus?.maskedKey ? (
                  <p className="pt-1 font-mono text-xs text-ink-muted">
                    {t('geminiKey.savedKeyLabel')}: {geminiKeyStatus.maskedKey}
                  </p>
                ) : null}
              </div>
              <div className="flex justify-center pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/app/dashboard', { replace: true })}
                >
                  {t('geminiKey.continueDashboard')}
                </Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-5">
              {/* Provider Selector Bar */}
              <Card padding="md" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">
                    {t('geminiKey.selectProviderLabel')}
                  </p>
                  {autoDetectedProvider ? (
                    <Badge tone="accent" icon={Sparkles}>
                      {t('geminiKey.autoDetectedBadge')}: {getProviderMeta(autoDetectedProvider).label}
                    </Badge>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                  {AI_PROVIDER_CATALOG.map((item) => {
                    const active = provider === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectProvider(item.id)}
                        className={cn(
                          'flex flex-col items-start gap-1 rounded-control border px-3 py-2.5 text-left text-xs transition-smooth',
                          active
                            ? 'border-primary bg-primary-soft text-primary font-semibold'
                            : 'border-line bg-canvas text-ink-secondary hover:border-primary/40 hover:text-ink'
                        )}
                      >
                        <span className="truncate w-full">{item.label}</span>
                        {item.keyPrefixHint ? (
                          <span className="font-mono text-[10px] opacity-75">
                            {item.keyPrefixHint}...
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] opacity-75">
                            HTTPS
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </Card>

              <div className="grid gap-6 md:grid-cols-12">
                {/* Beginner-friendly provider-specific 4-step guide */}
                <Card padding="lg" className="space-y-4 md:col-span-5">
                  <h2 className="text-sm font-semibold text-ink">
                    {t('geminiKey.howToTitle')} · {activeMeta.label}
                  </h2>
                  <ol className="space-y-3.5 text-sm text-ink-secondary">
                    {steps.map((step) => (
                      <li key={step.num} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                          {step.num}
                        </span>
                        <span className="leading-relaxed break-words">{step.text}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="flex items-start gap-2.5 rounded-control border border-line bg-canvas p-3 text-xs text-ink-muted">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>{t('geminiKey.securityNote')}</span>
                  </div>
                </Card>

                {/* API Key Input & Actions */}
                <Card padding="lg" className="flex flex-col justify-between md:col-span-7">
                  <form onSubmit={handleSave} className="space-y-4">
                    <div className="space-y-1">
                      <h2 className="text-base font-semibold text-ink">
                        {t('geminiKey.formTitle')}
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {t('geminiKey.formSubtitle')}
                      </p>
                    </div>

                    {activeMeta.requiresBaseUrl ? (
                      <Input
                        label={t('geminiKey.baseUrlLabel')}
                        type="url"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="https://api.example.com/v1"
                        leftIcon={Globe}
                        value={baseUrl}
                        onChange={(e) => {
                          setBaseUrl(e.target.value);
                          if (validationState) setValidationState(null);
                        }}
                        helper={t('geminiKey.baseUrlHttpsHint')}
                      />
                    ) : null}

                    <div className="space-y-2">
                      <Input
                        label={
                          activeMeta.requiresBaseUrl
                            ? t('geminiKey.modelRequiredLabel')
                            : t('geminiKey.modelOptionalLabel')
                        }
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder={
                          activeMeta.defaultModel || 'e.g., deepseek-chat or mistral-small-latest'
                        }
                        value={model}
                        onChange={(e) => {
                          setModel(e.target.value);
                          if (validationState) setValidationState(null);
                        }}
                      />
                      {activeMeta.suggestedModels.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {activeMeta.suggestedModels.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setModel(m)}
                              className={cn(
                                'rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-smooth',
                                model === m
                                  ? 'border-primary bg-primary-soft text-primary font-semibold'
                                  : 'border-line bg-canvas text-ink-muted hover:text-ink'
                              )}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <Input
                      label={`${activeMeta.label} · ${t('geminiKey.inputLabel')}`}
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={t('geminiKey.inputPlaceholder')}
                      leftIcon={KeyRound}
                      value={apiKey}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      helper={t('geminiKey.inputHelper')}
                    />

                    {validationState ? (
                      <div
                        role="alert"
                        className={
                          validationState.ok
                            ? 'rounded-control border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success'
                            : 'rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger'
                        }
                      >
                        {validationState.message}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        loading={validating}
                        disabled={saving || !apiKey.trim()}
                        onClick={handleValidate}
                      >
                        {t('geminiKey.validateBtn')}
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        loading={saving}
                        disabled={validating || !apiKey.trim()}
                        rightIcon={ArrowRight}
                      >
                        {t('geminiKey.saveConnectBtn')}
                      </Button>
                    </div>
                  </form>

                  <p className="mt-6 border-t border-line pt-4 text-xs text-ink-muted">
                    {t('geminiKey.onceSavedHint')}
                  </p>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
