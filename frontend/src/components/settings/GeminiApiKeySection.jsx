import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../ui';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  AI_PROVIDER_CATALOG,
  detectProviderFromKey,
  getProviderMeta,
  removeGeminiApiKey,
  saveAiApiKey,
  validateAiApiKey,
} from '../../services/geminiKeyService';
import { formatShortDate } from '../../utils/formatters';
import { cn } from '../../utils/classNames';

export function GeminiApiKeySection() {
  const { t, lang } = useLanguage();
  const { user, geminiKeyStatus, setGeminiKeyStatus } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [provider, setProvider] = useState(geminiKeyStatus?.provider || 'GEMINI');
  const [manualProviderChosen, setManualProviderChosen] = useState(false);
  const [autoDetectedProvider, setAutoDetectedProvider] = useState(null);
  const [model, setModel] = useState(geminiKeyStatus?.model || '');
  const [baseUrl, setBaseUrl] = useState(geminiKeyStatus?.baseUrl || '');
  const [newKey, setNewKey] = useState('');
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [feedback, setFeedback] = useState(null); // { ok: boolean, message: string } | null

  // Admin accounts do not use personal student AI API keys
  if (user?.role === 'ADMIN') {
    return null;
  }

  const isConnected = Boolean(geminiKeyStatus?.connected && geminiKeyStatus?.valid);
  const isInvalid = geminiKeyStatus?.status === 'invalid';
  const savedMeta = getProviderMeta(geminiKeyStatus?.provider || 'GEMINI');
  const activeMeta = getProviderMeta(provider);

  const openEditor = () => {
    const next = !editing;
    setEditing(next);
    if (next) {
      const currentProv = geminiKeyStatus?.provider || 'GEMINI';
      setProvider(currentProv);
      setModel(geminiKeyStatus?.model || getProviderMeta(currentProv).defaultModel || '');
      setBaseUrl(geminiKeyStatus?.baseUrl || '');
      setManualProviderChosen(false);
      setAutoDetectedProvider(null);
    }
    setNewKey('');
    setFeedback(null);
  };

  const handleSelectProvider = (nextProvider) => {
    const meta = getProviderMeta(nextProvider);
    setProvider(meta.id);
    setManualProviderChosen(true);
    setModel(meta.defaultModel || '');
    if (meta.id !== 'CUSTOM') setBaseUrl('');
    setFeedback(null);
  };

  const handleKeyChange = (val) => {
    setNewKey(val);
    if (feedback) setFeedback(null);
    const detected = detectProviderFromKey(val);
    setAutoDetectedProvider(detected);
    if (detected && !manualProviderChosen && detected !== provider) {
      const meta = getProviderMeta(detected);
      setProvider(detected);
      setModel(meta.defaultModel || '');
      if (detected !== 'CUSTOM') setBaseUrl('');
    }
  };

  const validateLocal = () => {
    if (!newKey.trim()) {
      setFeedback({ ok: false, message: t('geminiKey.emptyKeyError') });
      return false;
    }
    if (provider === 'CUSTOM') {
      if (!baseUrl.trim()) {
        setFeedback({ ok: false, message: t('geminiKey.baseUrlRequired') });
        return false;
      }
      if (!baseUrl.trim().toLowerCase().startsWith('https://')) {
        setFeedback({ ok: false, message: t('geminiKey.baseUrlHttpsHint') });
        return false;
      }
      if (!model.trim()) {
        setFeedback({ ok: false, message: t('geminiKey.modelRequired') });
        return false;
      }
    }
    return true;
  };

  const handleValidateNew = async () => {
    if (!validateLocal()) return;
    setValidating(true);
    setFeedback(null);
    try {
      const res = await validateAiApiKey({
        provider,
        apiKey: newKey.trim(),
        model: model.trim(),
        baseUrl: baseUrl.trim(),
      });
      setFeedback({
        ok: Boolean(res?.valid),
        message:
          res?.message || (res?.valid ? t('geminiKey.validSuccess') : t('geminiKey.invalidError')),
      });
    } catch (error) {
      setFeedback({
        ok: false,
        message: error?.message || t('geminiKey.invalidError'),
      });
    } finally {
      setValidating(false);
    }
  };

  const handleSaveNew = async (event) => {
    event.preventDefault();
    if (!validateLocal()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await saveAiApiKey({
        provider,
        apiKey: newKey.trim(),
        model: model.trim(),
        baseUrl: baseUrl.trim(),
      });
      setNewKey(''); // Never retain plaintext key in memory
      setAutoDetectedProvider(null);
      setEditing(false);
      setGeminiKeyStatus(updated);
      setFeedback({
        ok: true,
        message: updated?.message || t('geminiKey.savedSuccess'),
      });
      toast.success(t('geminiKey.updatedToast'));
    } catch (error) {
      // Old key remains untouched on backend if validation fails
      setFeedback({
        ok: false,
        message: error?.message || t('geminiKey.saveError'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRemove = async () => {
    setRemoving(true);
    try {
      const updated = await removeGeminiApiKey();
      setConfirmRemoveOpen(false);
      setEditing(false);
      setNewKey('');
      setGeminiKeyStatus(updated);
      toast.success(t('geminiKey.removedToast'));
      navigate('/app/connect-gemini', { replace: true });
    } catch (error) {
      setFeedback({
        ok: false,
        message: error?.message || t('geminiKey.removeError'),
      });
      setConfirmRemoveOpen(false);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold text-ink">
            {t('geminiKey.settingsSection')}
          </h2>
        </div>
        <Badge
          tone={isConnected ? 'success' : isInvalid ? 'warning' : 'neutral'}
          dot
        >
          {isConnected
            ? t('geminiKey.statusConnected')
            : isInvalid
              ? t('geminiKey.statusInvalid')
              : t('geminiKey.statusNotConnected')}
        </Badge>
      </div>

      {/* Masked status summary */}
      <div className="flex flex-col gap-3 rounded-control border border-line bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-ink">
              {isConnected
                ? t('geminiKey.savedKeyLabel')
                : t('geminiKey.noKeySavedLabel')}
            </p>
            {isConnected || isInvalid ? (
              <Badge tone="primary">{savedMeta.label}</Badge>
            ) : null}
            {geminiKeyStatus?.model ? (
              <Badge tone="neutral">{geminiKeyStatus.model}</Badge>
            ) : null}
          </div>

          {geminiKeyStatus?.maskedKey ? (
            <p className="font-mono text-xs text-ink-secondary">
              {geminiKeyStatus.maskedKey}
            </p>
          ) : (
            <p className="text-xs text-ink-muted">
              {t('geminiKey.connectPromptShort')}
            </p>
          )}
          {geminiKeyStatus?.baseUrl ? (
            <p className="truncate font-mono text-[11px] text-ink-muted">
              {geminiKeyStatus.baseUrl}
            </p>
          ) : null}
          {geminiKeyStatus?.updatedAt ? (
            <p className="text-[11px] text-ink-muted">
              {t('geminiKey.lastUpdated')}: {formatShortDate(geminiKeyStatus.updatedAt, lang)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={openEditor}
          >
            {editing ? t('common.cancel') : t('geminiKey.changeKeyBtn')}
          </Button>
          {isConnected || geminiKeyStatus?.maskedKey ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              leftIcon={Trash2}
              onClick={() => setConfirmRemoveOpen(true)}
            >
              {t('geminiKey.removeKeyBtn')}
            </Button>
          ) : null}
        </div>
      </div>

      {feedback && !editing ? (
        <div
          role="alert"
          className={
            feedback.ok
              ? 'flex items-center gap-2 rounded-control border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success'
              : 'rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger'
          }
        >
          {feedback.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Change Provider / API Key Form */}
      {editing ? (
        <form onSubmit={handleSaveNew} className="space-y-4 rounded-control border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>{t('geminiKey.replaceNote')}</span>
            {activeMeta.docsUrl ? (
              <a
                href={activeMeta.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {t('geminiKey.getKeyLink')} ({activeMeta.label})
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink">
                {t('geminiKey.selectProviderLabel')}
              </span>
              {autoDetectedProvider ? (
                <Badge tone="accent" icon={Sparkles}>
                  {t('geminiKey.autoDetectedBadge')}: {getProviderMeta(autoDetectedProvider).label}
                </Badge>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {AI_PROVIDER_CATALOG.map((item) => {
                const active = provider === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectProvider(item.id)}
                    className={cn(
                      'rounded-control border px-2.5 py-2 text-left text-[11px] transition-smooth',
                      active
                        ? 'border-primary bg-primary-soft font-semibold text-primary'
                        : 'border-line bg-canvas text-ink-secondary hover:border-primary/40 hover:text-ink'
                    )}
                  >
                    <span className="block truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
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
                if (feedback) setFeedback(null);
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
                if (feedback) setFeedback(null);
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
                        ? 'border-primary bg-primary-soft font-semibold text-primary'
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
            label={`${activeMeta.label} · ${t('geminiKey.newKeyLabel')}`}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={t('geminiKey.inputPlaceholder')}
            leftIcon={KeyRound}
            value={newKey}
            onChange={(e) => handleKeyChange(e.target.value)}
          />

          {feedback ? (
            <div
              role="alert"
              className={
                feedback.ok
                  ? 'rounded-control border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success'
                  : 'rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger'
              }
            >
              {feedback.message}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={validating}
              disabled={saving || !newKey.trim()}
              onClick={handleValidateNew}
            >
              {t('geminiKey.validateNewBtn')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={saving}
              disabled={validating || !newKey.trim()}
            >
              {t('geminiKey.saveNewBtn')}
            </Button>
          </div>
        </form>
      ) : null}

      <p className="flex items-start gap-2 text-xs text-ink-muted">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
        <span>{t('geminiKey.securityNote')}</span>
      </p>

      <ConfirmDialog
        open={confirmRemoveOpen}
        onClose={() => setConfirmRemoveOpen(false)}
        onConfirm={handleConfirmRemove}
        loading={removing}
        title={t('geminiKey.removeConfirmTitle')}
        description={t('geminiKey.removeConfirmBody')}
        confirmLabel={t('geminiKey.removeKeyBtn')}
      />
    </Card>
  );
}
