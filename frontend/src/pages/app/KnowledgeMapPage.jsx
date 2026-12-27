import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, MessageSquareText, Network, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card, ProgressBar, Skeleton } from '../../components/ui';
import { PageHeader } from '../../components/common/SharedWidgets';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { getKnowledgeMap } from '../../services/analyticsService';
import { cn } from '../../utils/classNames';

export default function KnowledgeMapPage() {
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();

  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('nn');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [zoom, setZoom] = useState(1);

  const [colors, setColors] = useState({
    primary: '',
    secondary: '',
    accent: '',
    surface: '',
    border: '',
    ink: '',
    muted: '',
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const s = getComputedStyle(document.documentElement);
      const get = (k) => s.getPropertyValue(k).trim();
      setColors({
        primary: get('--color-primary'),
        secondary: get('--color-secondary'),
        accent: get('--color-accent'),
        surface: get('--color-bg-surface'),
        border: get('--color-border-strong'),
        ink: get('--color-text-primary'),
        muted: get('--color-text-muted'),
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [resolvedTheme]);

  useEffect(() => {
    getKnowledgeMap()
      .then((data) => setGraph(data))
      .finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(() => {
    return Array.from(new Set(graph.nodes.map((n) => n.subject)));
  }, [graph.nodes]);

  const visibleNodes = useMemo(() => {
    return subjectFilter === 'all'
      ? graph.nodes
      : graph.nodes.filter((n) => n.subject === subjectFilter);
  }, [graph.nodes, subjectFilter]);

  const visibleIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(() => {
    return graph.edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));
  }, [graph.edges, visibleIds]);

  const selectedNode = visibleNodes.find((n) => n.id === selectedId) || visibleNodes[0] || null;

  const relatedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return visibleEdges.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id);
  }, [visibleEdges, selectedNode]);

  const connectedNodeIds = useMemo(() => {
    const set = new Set();
    if (selectedNode) set.add(selectedNode.id);
    relatedEdges.forEach((e) => {
      set.add(e.from);
      set.add(e.to);
    });
    return set;
  }, [selectedNode, relatedEdges]);

  const nodeColor = (type) => {
    if (type === 'core') return colors.primary;
    if (type === 'prerequisite') return colors.secondary;
    return colors.accent;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title={t('knowledgeMap.pageTitle')}
          subtitle={t('knowledgeMap.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="h-9 rounded-control border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="all">{t('knowledgeMap.filterAll')}</option>
                {subjects.map((subj) => (
                  <option key={subj} value={subj}>{subj}</option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="icon"
                aria-label={t('knowledgeMap.zoomOut')}
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label={t('knowledgeMap.zoomIn')}
                onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('knowledgeMap.resetView')}
                onClick={() => setZoom(1)}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          }
        />

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive SVG Graph Canvas */}
          <Card padding="none" className="overflow-hidden lg:col-span-8">
            <div className="flex flex-wrap items-center gap-4 border-b border-line bg-subtle/40 px-4 py-2.5 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                {t('knowledgeMap.legendCore')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                {t('knowledgeMap.legendPrerequisite')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                {t('knowledgeMap.legendRelated')}
              </span>
            </div>

            {loading ? (
              <div className="p-6">
                <Skeleton className="h-[460px] w-full" />
              </div>
            ) : (
              <div className="overflow-auto bg-canvas/50">
                <svg
                  viewBox="0 0 820 500"
                  className="h-[460px] w-full min-w-[640px] select-none transition-transform duration-200"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                >
                  {/* Directional Edges */}
                  {visibleEdges.map((edge) => {
                    const source = visibleNodes.find((n) => n.id === edge.from);
                    const target = visibleNodes.find((n) => n.id === edge.to);
                    if (!source || !target) return null;
                    const highlighted =
                      selectedNode &&
                      (edge.from === selectedNode.id || edge.to === selectedNode.id);

                    return (
                      <line
                        key={`${edge.from}-${edge.to}`}
                        x1={source.x}
                        y1={source.y}
                        x2={target.x}
                        y2={target.y}
                        stroke={highlighted ? colors.primary : colors.border}
                        strokeWidth={highlighted ? 2.5 : 1.5}
                        strokeDasharray={edge.relation === 'relates' ? '5 4' : undefined}
                        opacity={highlighted ? 0.95 : 0.55}
                      />
                    );
                  })}

                  {/* Concept Nodes */}
                  {visibleNodes.map((node) => {
                    const active = selectedNode?.id === node.id;
                    const dimmed = selectedNode && !connectedNodeIds.has(node.id);
                    const accent = nodeColor(node.type);

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        onClick={() => setSelectedId(node.id)}
                        className="cursor-pointer"
                        opacity={dimmed ? 0.42 : 1}
                      >
                        <circle
                          r={active ? 38 : 30}
                          fill={accent}
                          opacity={active ? 0.16 : 0.08}
                        />
                        <circle
                          r={24}
                          fill={colors.surface}
                          stroke={accent}
                          strokeWidth={active ? 3 : 2}
                        />
                        <text
                          textAnchor="middle"
                          dy="4"
                          fontSize="11"
                          fontWeight="700"
                          fill={accent}
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {node.mastery}%
                        </text>
                        <rect
                          x="-66"
                          y="31"
                          width="132"
                          height="24"
                          rx="8"
                          fill={colors.surface}
                          stroke={active ? accent : colors.border}
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          y="47"
                          fontSize="11"
                          fontWeight="600"
                          fill={colors.ink}
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </Card>

          {/* Concept Inspector Panel */}
          <Card padding="lg" className="flex flex-col justify-between gap-5 lg:col-span-4">
            {selectedNode ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      <Network className="h-3.5 w-3.5 text-primary" />
                      {t('knowledgeMap.inspectorTitle')}
                    </span>
                    <Badge
                      tone={
                        selectedNode.type === 'core'
                          ? 'primary'
                          : selectedNode.type === 'prerequisite'
                            ? 'secondary'
                            : 'accent'
                      }
                    >
                      {selectedNode.type === 'core'
                        ? t('knowledgeMap.legendCore')
                        : selectedNode.type === 'prerequisite'
                          ? t('knowledgeMap.legendPrerequisite')
                          : t('knowledgeMap.legendRelated')}
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl font-bold text-ink">
                      {selectedNode.label}
                    </h2>
                    <p className="text-xs font-medium text-primary">{selectedNode.subject}</p>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {selectedNode.description}
                    </p>
                  </div>

                  <ProgressBar
                    value={selectedNode.mastery}
                    label={t('knowledgeMap.masteryLabel')}
                    showValue
                    tone={selectedNode.mastery >= 75 ? 'success' : selectedNode.mastery >= 60 ? 'primary' : 'warning'}
                  />

                  <div className="space-y-2 border-t border-line pt-4">
                    <p className="text-xs font-semibold text-ink">
                      {t('knowledgeMap.relatedTopics')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {relatedEdges.map((edge) => {
                        const otherId = edge.from === selectedNode.id ? edge.to : edge.from;
                        const other = visibleNodes.find((n) => n.id === otherId);
                        if (!other) return null;
                        const relLabel =
                          edge.relation === 'depends'
                            ? t('knowledgeMap.relationshipDepends')
                            : edge.relation === 'enables'
                              ? t('knowledgeMap.relationshipEnables')
                              : t('knowledgeMap.relationshipRelates');
                        return (
                          <button
                            key={other.id}
                            type="button"
                            onClick={() => setSelectedId(other.id)}
                            className={cn(
                              'rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-primary/40 hover:text-primary transition-smooth'
                            )}
                          >
                            {other.label} <span className="text-ink-muted">· {relLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-control border border-line bg-subtle/50 p-3 text-xs">
                    <p className="text-ink-muted">{t('knowledgeMap.sourceDoc')}</p>
                    <p className="mt-0.5 font-semibold text-ink">{selectedNode.docTitle}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <Link to="/app/chat">
                    <Button variant="primary" leftIcon={MessageSquareText} className="w-full">
                      {t('knowledgeMap.askAiBtn')}
                    </Button>
                  </Link>
                  <Link to="/app/flashcards">
                    <Button variant="secondary" leftIcon={Layers} className="w-full">
                      {t('knowledgeMap.practiceCardsBtn')}
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink-secondary">{t('knowledgeMap.selectPrompt')}</p>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
