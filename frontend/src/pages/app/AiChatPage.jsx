import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PanelLeft, Sparkles, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, ErrorState, Skeleton } from '../../components/ui';
import { DocumentContextPanel } from '../../components/chat/DocumentContextPanel';
import { MessageBubble } from '../../components/chat/MessageBubble';
import { CitationDrawer } from '../../components/chat/CitationDrawer';
import { ChatInputBar } from '../../components/chat/ChatInputBar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { listDocuments } from '../../services/documentService';
import {
  deleteConversation,
  getSuggestedQuestions,
  listConversations,
  readBookmarks,
  saveConversation,
  streamChatResponse,
  toggleBookmarkItem,
} from '../../services/chatService';

export default function AiChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(conversationId || null);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [responseLang, setResponseLang] = useState(lang);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState(null);
  const abortControllerRef = useRef(null);
  const scrollEndRef = useRef(null);

  const [activeCitation, setActiveCitation] = useState(null);
  const [drawerCitation, setDrawerCitation] = useState(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState(() =>
    new Set(readBookmarks().map((b) => b.id))
  );

  // Sync default response language if global language changes before streaming
  useEffect(() => {
    if (!isStreaming) setResponseLang(lang);
  }, [lang, isStreaming]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [docsRes, convsRes] = await Promise.all([listDocuments(), listConversations()]);
      setDocuments(docsRes);
      setConversations(convsRes);

      const readyIds = docsRes.filter((d) => d.status === 'ready').map((d) => d.id);
      const targetConv = conversationId
        ? convsRes.find((c) => c.id === conversationId)
        : convsRes[0];

      if (targetConv) {
        setActiveConvId(targetConv.id);
        setMessages(targetConv.messages || []);
        setSelectedDocIds(
          targetConv.docIds?.filter((id) => readyIds.includes(id)) || readyIds.slice(0, 2)
        );
        const lastCitation = [...(targetConv.messages || [])]
          .reverse()
          .find((m) => m.citations?.length > 0)?.citations?.[0];
        setActiveCitation(lastCitation || null);
      } else {
        setActiveConvId(null);
        setMessages([]);
        setSelectedDocIds(readyIds.slice(0, 2));
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    loadWorkspace();
    return () => abortControllerRef.current?.abort();
  }, [loadWorkspace]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  const selectedDocs = useMemo(
    () => documents.filter((d) => selectedDocIds.includes(d.id)),
    [documents, selectedDocIds]
  );

  const suggestedQuestions = useMemo(
    () => getSuggestedQuestions(responseLang),
    [responseLang]
  );

  const handleToggleDoc = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSelectAllReady = () => {
    setSelectedDocIds(documents.filter((d) => d.status === 'ready').map((d) => d.id));
  };

  const handleNewChat = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStreamingMsgId(null);
    setActiveConvId(null);
    setMessages([]);
    setActiveCitation(null);
    setMobilePanelOpen(false);
    if (conversationId) navigate('/app/chat');
  };

  const handleSelectConversation = (convId) => {
    const conv = conversations.find((c) => c.id === convId);
    if (!conv) return;
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStreamingMsgId(null);
    setActiveConvId(conv.id);
    setMessages(conv.messages || []);
    if (conv.docIds?.length) setSelectedDocIds(conv.docIds);
    const lastCit = [...(conv.messages || [])]
      .reverse()
      .find((m) => m.citations?.length > 0)?.citations?.[0];
    setActiveCitation(lastCit || null);
    setMobilePanelOpen(false);
    navigate(`/app/chat/${conv.id}`, { replace: true });
  };

  const handleDeleteConversation = async (convId) => {
    await deleteConversation(convId);
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    toast.info(t('chat.threadDeleted'));
    if (activeConvId === convId) {
      handleNewChat();
    }
  };

  const persistThread = async (threadId, nextMessages, firstPrompt = '') => {
    const existing = conversations.find((c) => c.id === threadId);
    const title =
      existing?.title ||
      (firstPrompt.trim().slice(0, 48) || t('chat.untitledThread'));

    const updatedConv = {
      id: threadId,
      title,
      docIds: selectedDocIds,
      updatedAt: new Date().toISOString(),
      language: responseLang,
      messages: nextMessages,
    };

    await saveConversation(updatedConv);
    setConversations((prev) => {
      const rest = prev.filter((c) => c.id !== threadId);
      return [updatedConv, ...rest];
    });
  };

  const runAssistantResponse = async (promptText, baseMessages, threadId) => {
    const assistantMsgId = `msg-${Date.now()}-ai`;
    const placeholder = {
      id: assistantMsgId,
      role: 'assistant',
      language: responseLang,
      content: '',
      timestamp: new Date().toISOString(),
      citations: [],
      followUps: [],
    };

    const withPlaceholder = [...baseMessages, placeholder];
    setMessages(withPlaceholder);
    setIsStreaming(true);
    setStreamingMsgId(assistantMsgId);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await streamChatResponse({
        prompt: promptText,
        selectedDocs,
        language: responseLang,
        signal: controller.signal,
        onChunk: (partial) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, content: partial } : m))
          );
        },
      });

      const finalMsg = {
        ...placeholder,
        content: result.content,
        citations: result.citations || [],
        followUps: result.followUps || [],
      };
      const finalMessages = baseMessages.concat(finalMsg);
      setMessages(finalMessages);
      if (finalMsg.citations?.[0]) setActiveCitation(finalMsg.citations[0]);
      await persistThread(threadId, finalMessages, promptText);
    } catch {
      toast.error(t('states.errorDescription'));
    } finally {
      setIsStreaming(false);
      setStreamingMsgId(null);
      abortControllerRef.current = null;
    }
  };

  const handleSend = async (customPrompt) => {
    const prompt = (customPrompt ?? inputValue).trim();
    if (!prompt || isStreaming) return;
    if (selectedDocIds.length === 0) {
      toast.info(t('chat.selectDocWarning'));
      return;
    }

    const threadId = activeConvId || `conv-${Date.now()}`;
    if (!activeConvId) setActiveConvId(threadId);

    const userMsg = {
      id: `msg-${Date.now()}-usr`,
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };

    const nextBase = [...messages, userMsg];
    setMessages(nextBase);
    setInputValue('');
    await runAssistantResponse(prompt, nextBase, threadId);
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleRegenerate = async () => {
    if (isStreaming || messages.length < 2) return;
    const lastUserIndex = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;
    const lastUser = messages[lastUserIndex];
    const trimmed = messages.slice(0, lastUserIndex + 1);
    const threadId = activeConvId || `conv-${Date.now()}`;
    await runAssistantResponse(lastUser.content, trimmed, threadId);
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    toast.success(t('chat.answerCopied'));
  };

  const handleToggleBookmark = (message) => {
    const bookmark = {
      id: `bm-chat-${message.id}`,
      type: 'chat',
      title: message.content.slice(0, 72) + (message.content.length > 72 ? '...' : ''),
      content: message.content,
      docTitle: message.citations?.[0]?.docTitle || 'AI Study Chat',
      page: message.citations?.[0]?.page || null,
      createdAt: new Date().toISOString(),
    };
    const { saved, items } = toggleBookmarkItem(bookmark);
    setBookmarkedIds(new Set(items.map((i) => i.id)));
    toast.success(saved ? t('chat.bookmarkSaved') : t('chat.bookmarkRemoved'));
  };

  const handleCitationClick = (cit) => {
    setActiveCitation(cit);
    setDrawerCitation(cit);
  };

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-7rem)] min-h-[540px] flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-card">
        {/* Compact Mobile Context Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5 lg:hidden">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={PanelLeft}
            onClick={() => setMobilePanelOpen(true)}
          >
            {t('chat.togglePanel')}
          </Button>
          <Badge tone="primary">
            {selectedDocIds.length} {t('chat.selectedDocs')}
          </Badge>
        </div>

        {loading ? (
          <div className="grid flex-1 lg:grid-cols-12">
            <div className="hidden space-y-3 border-r border-line p-4 lg:col-span-4 lg:block xl:col-span-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6 lg:col-span-8 xl:col-span-9">
              <Skeleton className="h-24 w-2/3" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <ErrorState onRetry={loadWorkspace} />
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 lg:grid-cols-12">
            {/* Desktop Left Split Panel: Documents & History */}
            <div className="hidden min-h-0 border-r border-line lg:col-span-4 lg:block xl:col-span-3">
              <DocumentContextPanel
                documents={documents}
                selectedDocIds={selectedDocIds}
                onToggleDoc={handleToggleDoc}
                onSelectAllReady={handleSelectAllReady}
                onClearDocs={() => setSelectedDocIds([])}
                conversations={conversations}
                activeConversationId={activeConvId}
                onSelectConversation={handleSelectConversation}
                onNewChat={handleNewChat}
                onDeleteConversation={handleDeleteConversation}
                activeCitation={activeCitation}
                onInspectCitation={setDrawerCitation}
              />
            </div>

            {/* Right Split Panel: Conversation Thread */}
            <div className="flex min-h-0 flex-col bg-canvas/50 lg:col-span-8 xl:col-span-9">
              {/* Scrollable Messages Area */}
              <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                <div className="mx-auto max-w-3xl space-y-6">
                  {messages.length === 0 ? (
                    <div className="py-6 text-center space-y-6 animate-fade-up">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-sm">
                        <Sparkles className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="space-y-2">
                        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                          {t('chat.starterTitle')}
                        </h1>
                        <p className="mx-auto max-w-lg text-sm text-ink-secondary">
                          {t('chat.starterSubtitle')}
                        </p>
                      </div>

                      <div className="space-y-3 text-left">
                        <p className="text-center text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          {t('chat.suggestedHeading')}
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {suggestedQuestions.map((prompt) => (
                            <Card
                              key={prompt}
                              interactive
                              padding="sm"
                              onClick={() => handleSend(prompt)}
                              className="text-sm font-medium text-ink-secondary hover:text-primary"
                            >
                              {prompt}
                            </Card>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        userName={user?.fullName || 'Student'}
                        isStreaming={isStreaming && msg.id === streamingMsgId}
                        isLastAssistant={msg.id === lastAssistantId}
                        isBookmarked={bookmarkedIds.has(`bm-chat-${msg.id}`)}
                        onCopy={handleCopy}
                        onRegenerate={handleRegenerate}
                        onToggleBookmark={handleToggleBookmark}
                        onCitationClick={handleCitationClick}
                        onFollowUpClick={(q) => handleSend(q)}
                      />
                    ))
                  )}
                  <div ref={scrollEndRef} />
                </div>
              </div>

              {/* Sticky Input Composer */}
              <ChatInputBar
                value={inputValue}
                onChange={setInputValue}
                onSend={() => handleSend()}
                onStop={handleStop}
                isStreaming={isStreaming}
                selectedCount={selectedDocIds.length}
                responseLang={responseLang}
                onResponseLangChange={setResponseLang}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Drawer for Documents & History */}
      {mobilePanelOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setMobilePanelOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-80 max-w-[88vw] flex-col border-r border-line bg-surface shadow-popover">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-sm font-semibold text-ink">{t('chat.togglePanel')}</span>
              <button
                type="button"
                onClick={() => setMobilePanelOpen(false)}
                aria-label={t('common.close')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <DocumentContextPanel
                documents={documents}
                selectedDocIds={selectedDocIds}
                onToggleDoc={handleToggleDoc}
                onSelectAllReady={handleSelectAllReady}
                onClearDocs={() => setSelectedDocIds([])}
                conversations={conversations}
                activeConversationId={activeConvId}
                onSelectConversation={handleSelectConversation}
                onNewChat={handleNewChat}
                onDeleteConversation={handleDeleteConversation}
                activeCitation={activeCitation}
                onInspectCitation={(cit) => {
                  setMobilePanelOpen(false);
                  setDrawerCitation(cit);
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Citation Inspector Drawer */}
      <CitationDrawer
        citation={drawerCitation}
        open={Boolean(drawerCitation)}
        onClose={() => setDrawerCitation(null)}
      />
    </DashboardLayout>
  );
}
