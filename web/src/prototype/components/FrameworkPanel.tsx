import React, { useMemo, useState } from 'react';
import { Award, Compass, Layers, SlidersHorizontal } from 'lucide-react';
import type { Copy } from '../i18n';
import type { DeliberationSession, ScenarioBranch } from '../types';
import {
  HAT_ORDER,
  buildDefaultDecisionMatrix,
  buildDefaultThinkingHats,
  scoreMatrix,
} from '@/lib/deliberation/plan';
import type {
  FrameworkId,
  MatrixCriterionId,
  MatrixOptionId,
  Round,
  ThinkingHatId,
} from '@/lib/deliberation/types';

interface Props {
  round: Round;
  session: DeliberationSession;
  t: Copy;
  compact?: boolean;
}

const ScenariosPanel: React.FC<Props> = ({ session, compact }) => {
  const branches: {
    id: 'good' | 'normal' | 'bad';
    branch: ScenarioBranch;
    borderClass: string;
    dotClass: string;
  }[] = [
    {
      id: 'good',
      branch: session.scenarios.good,
      borderClass: 'border-sage/45 bg-surface',
      dotClass: 'bg-sage',
    },
    {
      id: 'normal',
      branch: session.scenarios.normal,
      borderClass: 'border-brass/45 bg-surface',
      dotClass: 'bg-brass',
    },
    {
      id: 'bad',
      branch: session.scenarios.bad,
      borderClass: 'border-terracotta/45 bg-surface',
      dotClass: 'bg-terracotta',
    },
  ];

  return (
    <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
      {branches.map(({ id, branch, borderClass, dotClass }) => (
        <div
          key={id}
          data-scenario-branch={id}
          className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${borderClass}`}
        >
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
            <h4 className="font-serif text-base text-ink sm:text-lg">{branch.title}</h4>
          </div>
          {branch.subtitle && <p className="mt-1 text-xs text-ink-muted">{branch.subtitle}</p>}
          <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
            {branch.description}
          </p>
          {branch.actions.length > 0 && (
            <ul className="mt-3.5 space-y-1.5">
              {branch.actions.map((action, idx) => (
                <li
                  key={`${idx}-${action}`}
                  className="border-l-2 border-brass/40 pl-3 text-xs leading-relaxed text-ink-muted sm:text-sm"
                >
                  {action}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
};

const SixHatsPanel: React.FC<Props> = ({ round, session, t, compact }) => {
  const hatMeta: Record<
    ThinkingHatId,
    { title: string; rolePrompt: string; dotClass: string; borderClass: string }
  > = {
    white: {
      title: t.hatWhite,
      rolePrompt: t.hatWhiteBody,
      dotClass: 'border border-border bg-background',
      borderClass: 'border-border bg-surface',
    },
    red: {
      title: t.hatRed,
      rolePrompt: t.hatRedBody,
      dotClass: 'bg-terracotta',
      borderClass: 'border-terracotta/35 bg-surface',
    },
    black: {
      title: t.hatBlack,
      rolePrompt: t.hatBlackBody,
      dotClass: 'bg-ink',
      borderClass: 'border-border bg-surface-2/60',
    },
    yellow: {
      title: t.hatYellow,
      rolePrompt: t.hatYellowBody,
      dotClass: 'bg-brass',
      borderClass: 'border-brass/40 bg-surface',
    },
    green: {
      title: t.hatGreen,
      rolePrompt: t.hatGreenBody,
      dotClass: 'bg-sage',
      borderClass: 'border-sage/40 bg-surface',
    },
    blue: {
      title: t.hatBlue,
      rolePrompt: t.hatBlueBody,
      dotClass: 'bg-brass/75',
      borderClass: 'border-brass/30 bg-background/60',
    },
  };

  const resolvedHats = useMemo(() => {
    const raw = round.frameworkOutput.hats ?? session.hats ?? [];
    const partial = Object.fromEntries(raw.map((item) => [item.id, item.insight]));
    return buildDefaultThinkingHats(partial, {
      white: t.hatWhiteBody,
      red: t.hatRedBody,
      black: t.hatBlackBody,
      yellow: t.hatYellowBody,
      green: t.hatGreenBody,
      blue: t.hatBlueBody,
    });
  }, [round.frameworkOutput.hats, session.hats, t]);

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">{t.hatsIntro}</p>
      <div
        className={`grid gap-3 ${
          compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {HAT_ORDER.map((hatId) => {
          const meta = hatMeta[hatId];
          const note = resolvedHats.find((item) => item.id === hatId);
          return (
            <article
              key={hatId}
              data-thinking-hat={hatId}
              className={`min-w-0 rounded-2xl border p-4 ${meta.borderClass}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-3 w-3 shrink-0 rounded-full ${meta.dotClass}`}
                  aria-hidden="true"
                />
                <h4 className="font-serif text-base text-ink">{meta.title}</h4>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{meta.rolePrompt}</p>
              <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                {note?.insight}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
};

const DecisionMatrixPanel: React.FC<Props> = ({ round, session, t, compact }) => {
  const baseMatrix = useMemo(
    () =>
      round.frameworkOutput.matrix ??
      session.matrix ??
      buildDefaultDecisionMatrix({
        optionA: t.matrixOptionA,
        optionB: t.matrixOptionB,
        optionC: t.matrixOptionC,
      }),
    [round.frameworkOutput.matrix, session.matrix, t]
  );

  const [weights, setWeights] = useState<Partial<Record<MatrixCriterionId, number>>>({});

  const scored = useMemo(() => scoreMatrix(baseMatrix, weights), [baseMatrix, weights]);

  const criterionLabel: Record<MatrixCriterionId, string> = {
    cost: t.matrixCriterionCost,
    speed: t.matrixCriterionSpeed,
    risk: t.matrixCriterionRisk,
    reversibility: t.matrixCriterionReversibility,
  };

  const fallbackOptionLabel: Record<MatrixOptionId, string> = {
    optionA: t.matrixOptionA,
    optionB: t.matrixOptionB,
    optionC: t.matrixOptionC,
  };

  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">{t.matrixIntro}</p>

      <div
        className={`grid gap-2.5 rounded-xl border border-border bg-background/60 p-3.5 ${
          compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {scored.criteria.map((criterion) => (
          <label
            key={criterion.id}
            className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-surface p-2.5"
          >
            <span className="flex items-center justify-between gap-2 text-xs font-semibold text-ink">
              <span className="truncate">{criterionLabel[criterion.id]}</span>
              <span className="shrink-0 rounded bg-brass/15 px-1.5 py-0.5 font-mono text-[11px] text-brass">
                {t.matrixWeightHeader}: {criterion.weight}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={5}
              step={1}
              data-matrix-weight={criterion.id}
              aria-label={`${criterionLabel[criterion.id]} (${t.matrixWeightHeader})`}
              value={criterion.weight}
              onChange={(event) =>
                setWeights((prev) => ({
                  ...prev,
                  [criterion.id]: Number(event.target.value),
                }))
              }
              className="h-2 w-full cursor-pointer accent-[var(--color-accent)]"
            />
          </label>
        ))}
      </div>

      {scored.leaderId === null && (
        <p className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs text-ink-muted">
          {t.matrixLeadingNone}
        </p>
      )}

      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'md:grid-cols-3'}`}>
        {scored.options.map((opt) => {
          const isLeader = scored.leaderId === opt.id;
          const displayLabel = opt.label || fallbackOptionLabel[opt.id];
          const pct = scored.maxTotal > 0 ? Math.round((opt.total / scored.maxTotal) * 100) : 0;
          return (
            <article
              key={opt.id}
              data-matrix-option={opt.id}
              data-matrix-leading={isLeader ? 'true' : 'false'}
              className={`min-w-0 rounded-2xl border p-4 transition ${
                isLeader
                  ? 'border-brass bg-brass/10'
                  : 'border-border bg-surface'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="min-w-0 font-serif text-base leading-snug text-ink">
                  {displayLabel}
                </h4>
                {isLeader && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brass px-2 py-0.5 text-[11px] font-semibold text-accent-ink">
                    <Award className="h-3 w-3" aria-hidden="true" />
                    {t.matrixLeading}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span
                  data-matrix-total={opt.id}
                  className="font-serif text-2xl font-semibold text-ink"
                >
                  {opt.total}
                </span>
                <span className="text-xs text-ink-muted">
                  {t.matrixMaxOf.replace('{max}', String(scored.maxTotal))} ({pct}%)
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border/60">
                <div
                  className={`h-full rounded-full transition-all ${
                    isLeader ? 'bg-brass' : 'bg-sage'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <dl className="mt-3.5 space-y-1.5 border-t border-border pt-3 text-xs">
                {scored.criteria.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <dt className="truncate text-ink-muted">{criterionLabel[c.id]}</dt>
                    <dd className="shrink-0 font-mono text-ink">
                      {opt.scores[c.id]}/10 × {c.weight} ={' '}
                      <span className="font-semibold">{opt.weightedBreakdown[c.id]}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          );
        })}
      </div>
    </div>
  );
};

const FrameworkPanel: React.FC<Props> = (props) => {
  const { round, t, compact } = props;
  const [activeFramework, setActiveFramework] = useState<FrameworkId>(
    round.framework ?? 'scenarios'
  );

  const tabs: { id: FrameworkId; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'scenarios', label: t.scenariosLabel, Icon: Compass },
    { id: 'hats', label: t.hatsLabel, Icon: Layers },
    { id: 'matrix', label: t.matrixLabel, Icon: SlidersHorizontal },
  ];

  const activeHeading =
    activeFramework === 'hats'
      ? t.hatsLabel
      : activeFramework === 'matrix'
        ? t.matrixLabel
        : t.scenariosLabel;

  return (
    <section
      aria-labelledby="framework-panel-heading"
      className={`rounded-2xl border border-border bg-surface ${compact ? 'p-3.5' : 'p-5 sm:p-6'}`}
    >
      <div
        className={`flex flex-col border-b border-border pb-3.5 ${
          compact ? 'gap-2.5' : 'gap-3 sm:flex-row sm:items-center sm:justify-between'
        }`}
      >
        <h3 id="framework-panel-heading" className="font-serif text-lg text-ink sm:text-xl">
          {activeHeading}
        </h3>

        <div
          role="tablist"
          aria-label={t.framing}
          className="flex flex-wrap gap-1.5"
        >
          {tabs.map(({ id, label, Icon }) => {
            const isSelected = activeFramework === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                data-framework-tab={id}
                aria-selected={isSelected}
                onClick={() => setActiveFramework(id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-brass bg-brass/15 text-ink'
                    : 'border-border bg-background/60 text-ink-muted hover:border-brass/50 hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        {activeFramework === 'hats' ? (
          <SixHatsPanel {...props} />
        ) : activeFramework === 'matrix' ? (
          <DecisionMatrixPanel {...props} />
        ) : (
          <ScenariosPanel {...props} />
        )}
      </div>
    </section>
  );
};

export default FrameworkPanel;
