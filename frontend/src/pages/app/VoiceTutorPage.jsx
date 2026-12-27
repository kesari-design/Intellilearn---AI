import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileText,
  Mic,
  MicOff,
  Play,
  Send,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Skeleton,
  ToggleSwitch,
} from '../../components/ui';
import { PageHeader, StatusBadge } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { listDocuments } from '../../services/documentService';
import { streamChatResponse } from '../../services/chatService';
import { cn } from '../../utils/classNames';
import { formatShortDate } from '../../utils/formatters';

export default function VoiceTutorPage() {
  const { t, lang } = useLanguage();

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docsError, setDocsError] = useState('');
  const [docNotice, setDocNotice] = useState('');
  const [speechLang, setSpeechLang] = useState(lang === 'te' ? 'te-IN' : 'en-US');
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'speaking'
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [rate, setRate] = useState(1);
  const [typedPrompt, setTypedPrompt] = useState('');
  const [transcript, setTranscript] = useState([]);
  const [liveCaption, setLiveCaption] = useState('');

  const recognitionRef = useRef(null);

  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
  const speechSupported = Boolean(SpeechRecognitionAPI);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    setDocsError('');
    try {
      const docs = await listDocuments();
      const safeDocs = Array.isArray(docs) ? docs : [];
      setDocuments(safeDocs);
      setSelectedDocId((prev) =>
        prev && safeDocs.some((d) => String(d.id) === String(prev) && d.status === 'ready')
          ? prev
          : ''
      );
    } catch (error) {
      setDocsError(error?.message || t('voiceTutor.loadDocsError'));
    } finally {
      setLoadingDocs(false);
    }
  }, [t]);

  useEffect(() => {
    loadDocuments();

    return () => {
      recognitionRef.current?.abort?.();
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [loadDocuments, ttsSupported]);

  const selectedDoc =
    documents.find((d) => String(d.id) === String(selectedDocId)) || null;

  const openDocumentPicker = () => {
    setDocModalOpen(true);
    loadDocuments();
  };

  const handleSelectDocument = (doc) => {
    if (!doc || doc.status !== 'ready') return;
    setSelectedDocId(doc.id);
    setDocNotice('');
    setDocModalOpen(false);
  };

  const speakText = (text) => {
    if (!ttsSupported || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang;
    utterance.rate = rate;
    utterance.onstart = () => setStatus('speaking');
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');
    window.speechSynthesis.speak(utterance);
  };

  const stopAudio = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    setStatus('idle');
  };

  const askTutor = async (questionText) => {
    const clean = String(questionText || '').trim();
    if (!clean) return;
    if (!selectedDoc) {
      setDocNotice(t('voiceTutor.selectDocPrompt'));
      openDocumentPicker();
      return;
    }
    setDocNotice('');
    setStatus('processing');
    setLiveCaption('');
    setTypedPrompt('');

    const userEntry = { id: `vt-u-${Date.now()}`, role: 'user', text: clean };
    setTranscript((prev) => [...prev, userEntry]);

    try {
      const result = await streamChatResponse({
        prompt: clean,
        selectedDocs: [selectedDoc],
        language: speechLang.startsWith('te') ? 'te' : 'en',
        onChunk: () => {},
      });

      const aiEntry = {
        id: `vt-a-${Date.now()}`,
        role: 'assistant',
        text: result.content,
        citation: result.citations?.[0] || null,
        citations: Array.isArray(result.citations) ? result.citations : [],
      };
      setTranscript((prev) => [...prev, aiEntry]);

      if (autoSpeak && ttsSupported) {
        speakText(result.content);
      } else {
        setStatus('idle');
      }
    } catch (error) {
      const errMsg = error?.message || t('voiceTutor.queryError');
      setTranscript((prev) => [
        ...prev,
        {
          id: `vt-e-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          citation: null,
          citations: [],
          isError: true,
        },
      ]);
      setStatus('idle');
    }
  };

  const startListening = () => {
    if (!SpeechRecognitionAPI) return;
    stopAudio();
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = speechLang;
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setStatus('listening');
      setLiveCaption('');
    };
    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join('');
      setLiveCaption(text);
      if (event.results[event.results.length - 1].isFinal) {
        recognition.stop();
        askTutor(text);
      }
    };
    recognition.onerror = () => setStatus('idle');
    recognition.onend = () => {
      setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop?.();
    setStatus('idle');
  };

  const lastAiMessage = [...transcript].reverse().find((m) => m.role === 'assistant');

  const statusText =
    status === 'listening'
      ? t('voiceTutor.statusListening')
      : status === 'processing'
        ? t('voiceTutor.statusProcessing')
        : status === 'speaking'
          ? t('voiceTutor.statusSpeaking')
          : t('voiceTutor.statusIdle');

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('voiceTutor.pageTitle')}
          subtitle={t('voiceTutor.pageSubtitle')}
          actions={
            <>
              <Button
                variant={selectedDoc ? 'secondary' : 'primary'}
                size="sm"
                leftIcon={FileText}
                onClick={openDocumentPicker}
              >
                {selectedDoc
                  ? t('voiceTutor.changeDocumentBtn')
                  : t('voiceTutor.selectDocumentBtn')}
              </Button>
              <select
                value={speechLang}
                onChange={(e) => setSpeechLang(e.target.value)}
                aria-label={t('voiceTutor.languageLabel')}
                className="h-9 rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="en-US">English (US)</option>
                <option value="te-IN">తెలుగు (IN)</option>
              </select>
            </>
          }
        />

        {/* Selected Document Indicator Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-2.5 text-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                {t('voiceTutor.selectedLabel')}
              </p>
              {loadingDocs ? (
                <p className="text-xs text-ink-secondary">{t('voiceTutor.loadingDocs')}</p>
              ) : docsError ? (
                <p className="text-xs text-danger">{docsError}</p>
              ) : selectedDoc ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-semibold text-ink">{selectedDoc.title}</p>
                  {selectedDoc.fileName && selectedDoc.fileName !== selectedDoc.title ? (
                    <span className="hidden truncate text-xs text-ink-muted sm:inline">
                      ({selectedDoc.fileName})
                    </span>
                  ) : null}
                  <StatusBadge status={selectedDoc.status} />
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">
                  {docNotice ||
                    (documents.length === 0
                      ? t('voiceTutor.emptyDocs')
                      : t('voiceTutor.noDocSelected'))}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {docsError ? (
              <Button variant="secondary" size="sm" onClick={loadDocuments}>
                {t('common.retry')}
              </Button>
            ) : documents.length === 0 && !loadingDocs ? (
              <Link to="/app/documents">
                <Button variant="secondary" size="sm" leftIcon={Upload}>
                  {t('voiceTutor.goToDocuments')}
                </Button>
              </Link>
            ) : (
              <Button variant="ghost" size="sm" onClick={openDocumentPicker}>
                {selectedDoc
                  ? t('voiceTutor.changeDocumentBtn')
                  : t('voiceTutor.selectDocumentBtn')}
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Mic Orb Panel */}
          <Card padding="lg" className="flex flex-col items-center justify-between gap-6 text-center lg:col-span-5">
            <Badge
              tone={
                status === 'listening'
                  ? 'primary'
                  : status === 'speaking'
                    ? 'success'
                    : status === 'processing'
                      ? 'warning'
                      : 'neutral'
              }
              dot
            >
              {statusText}
            </Badge>

            {/* Animated Orb */}
            <div className="relative flex h-44 w-44 items-center justify-center">
              <span
                className={cn(
                  'absolute inset-0 rounded-full transition-smooth',
                  status === 'listening'
                    ? 'animate-ping bg-primary/20'
                    : status === 'speaking'
                      ? 'animate-pulse bg-success/20'
                      : 'bg-primary-soft/50'
                )}
                aria-hidden="true"
              />
              <button
                type="button"
                disabled={!speechSupported || status === 'processing'}
                onClick={status === 'listening' ? stopListening : startListening}
                aria-label={status === 'listening' ? t('voiceTutor.stopMic') : t('voiceTutor.startMic')}
                className={cn(
                  'relative z-10 flex h-28 w-28 items-center justify-center rounded-full shadow-popover transition-smooth disabled:opacity-50',
                  status === 'listening'
                    ? 'bg-danger text-white'
                    : status === 'speaking'
                      ? 'bg-success text-white'
                      : 'bg-brand-gradient text-white hover:scale-105'
                )}
              >
                {status === 'listening' ? (
                  <MicOff className="h-10 w-10" />
                ) : status === 'speaking' ? (
                  <Volume2 className="h-10 w-10" />
                ) : (
                  <Mic className="h-10 w-10" />
                )}
              </button>
            </div>

            {liveCaption ? (
              <p className="rounded-control border border-line bg-subtle/60 px-3 py-2 text-xs italic text-ink-secondary">
                “{liveCaption}”
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {status === 'speaking' ? (
                <Button variant="danger" size="sm" leftIcon={Square} onClick={stopAudio}>
                  {t('voiceTutor.stopAudio')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Play}
                  disabled={!lastAiMessage || !ttsSupported}
                  onClick={() => lastAiMessage && speakText(lastAiMessage.text)}
                >
                  {t('voiceTutor.playLast')}
                </Button>
              )}
            </div>

            {/* Playback Settings */}
            <div className="w-full space-y-3 border-t border-line pt-4 text-left text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink-secondary">{t('voiceTutor.autoSpeak')}</span>
                <ToggleSwitch
                  checked={autoSpeak}
                  onChange={setAutoSpeak}
                  label={t('voiceTutor.autoSpeak')}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-ink-secondary">{t('voiceTutor.speedLabel')}</span>
                <div className="flex gap-1">
                  {[0.85, 1, 1.25].map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => setRate(speed)}
                      className={cn(
                        'rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold',
                        rate === speed
                          ? 'border-primary bg-primary-soft text-primary'
                          : 'border-line bg-surface text-ink-muted'
                      )}
                    >
                      {speed}×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!speechSupported ? (
              <p className="rounded-control border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning">
                {t('voiceTutor.fallbackHint')}
              </p>
            ) : null}
          </Card>

          {/* Transcript & Typed Fallback */}
          <Card padding="lg" className="flex min-h-[460px] flex-col justify-between gap-4 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-base font-semibold text-ink">{t('voiceTutor.transcriptTitle')}</h2>
              {transcript.length > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={Trash2}
                  onClick={() => {
                    stopAudio();
                    setTranscript([]);
                  }}
                >
                  {t('voiceTutor.clearTranscript')}
                </Button>
              ) : null}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {transcript.length === 0 ? (
                <div className="space-y-4 py-8 text-center">
                  <Sparkles className="mx-auto h-7 w-7 text-primary" />
                  <p className="mx-auto max-w-sm text-sm text-ink-secondary">
                    {t('voiceTutor.emptyTranscript')}
                  </p>
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-medium text-ink-muted">{t('voiceTutor.suggestedPrompts')}</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {[t('voiceTutor.prompt1'), t('voiceTutor.prompt2'), t('voiceTutor.prompt3')].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => askTutor(p)}
                          className="rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-primary/40 hover:text-primary transition-smooth"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                transcript.map((entry) => (
                  <div
                    key={entry.id}
                    className={cn(
                      'rounded-card p-3.5 text-sm leading-relaxed',
                      entry.role === 'user'
                        ? 'ml-auto max-w-[85%] bg-primary text-white'
                        : 'max-w-[90%] border border-line bg-canvas/80 text-ink'
                    )}
                  >
                    <p className={cn('whitespace-pre-wrap', entry.isError && 'text-danger')}>
                      {entry.text}
                    </p>
                    {entry.citations?.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {entry.citations.map((cit, idx) => (
                          <span
                            key={cit.id || `${entry.id}-cit-${idx}`}
                            className="inline-flex items-center rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] text-primary"
                          >
                            [{cit.docTitle} · p. {cit.page}]
                          </span>
                        ))}
                      </div>
                    ) : entry.citation ? (
                      <p className="mt-2 font-mono text-[11px] text-primary">
                        [{entry.citation.docTitle} · p. {entry.citation.page}]
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askTutor(typedPrompt);
              }}
              className="flex items-center gap-2 border-t border-line pt-3"
            >
              <Input
                value={typedPrompt}
                onChange={(e) => setTypedPrompt(e.target.value)}
                placeholder={t('voiceTutor.typePlaceholder')}
                containerClassName="flex-1"
              />
              <Button
                type="submit"
                variant="primary"
                rightIcon={Send}
                disabled={!typedPrompt.trim() || status === 'processing'}
              >
                {t('voiceTutor.askBtn')}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* Select Document Modal */}
      <Modal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title={t('voiceTutor.modalTitle')}
        description={t('voiceTutor.modalSubtitle')}
        size="md"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setDocModalOpen(false)}>
            {t('common.close')}
          </Button>
        }
      >
        {loadingDocs ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : docsError ? (
          <ErrorState
            description={docsError}
            onRetry={loadDocuments}
          />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={t('voiceTutor.emptyDocs')}
            description={t('voiceTutor.modalSubtitle')}
            action={
              <Link to="/app/documents" onClick={() => setDocModalOpen(false)}>
                <Button variant="primary" size="sm" leftIcon={Upload}>
                  {t('voiceTutor.goToDocuments')}
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {documents.map((doc) => {
              const isSelected = String(doc.id) === String(selectedDocId);
              const isReady = doc.status === 'ready';
              return (
                <button
                  key={doc.id}
                  type="button"
                  disabled={!isReady}
                  onClick={() => handleSelectDocument(doc)}
                  className={cn(
                    'flex w-full items-start justify-between gap-3 rounded-card border p-3.5 text-left transition-smooth',
                    isSelected
                      ? 'border-primary bg-primary-soft/60'
                      : isReady
                        ? 'border-line bg-canvas/70 hover:border-primary/40 hover:bg-subtle/60'
                        : 'cursor-not-allowed border-line bg-canvas/40 opacity-65'
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-control',
                        isSelected
                          ? 'bg-primary text-white'
                          : 'bg-surface text-primary border border-line'
                      )}
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-ink">
                          {doc.title}
                        </p>
                        {isSelected ? (
                          <Badge tone="primary" icon={CheckCircle2}>
                            {t('voiceTutor.selectedBadge')}
                          </Badge>
                        ) : null}
                      </div>
                      {doc.fileName ? (
                        <p className="truncate text-xs text-ink-muted">{doc.fileName}</p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-ink-secondary">
                        <StatusBadge status={doc.status} />
                        {doc.uploadedAt ? (
                          <span>
                            {t('voiceTutor.uploadedOn')} {formatShortDate(doc.uploadedAt, lang)}
                          </span>
                        ) : null}
                      </div>
                      {!isReady ? (
                        <p className="text-[11px] text-ink-muted">
                          {t('voiceTutor.notReadyHint')}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
