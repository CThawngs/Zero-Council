/**
 * Pure structured deliberation helpers for Six Thinking Hats and Weighted Decision Matrix scoring
 * (SRS FR06, FR13, Table 2.2). Zero React/DOM dependencies so unit tests and UI share one engine.
 */

import type {
  DecisionMatrix,
  MatrixCriterion,
  MatrixCriterionId,
  MatrixOptionId,
  ThinkingHatId,
  ThinkingHatNote,
} from './types.ts';

export const HAT_ORDER: readonly ThinkingHatId[] = [
  'white',
  'red',
  'black',
  'yellow',
  'green',
  'blue',
] as const;

export const MATRIX_CRITERIA_ORDER: readonly MatrixCriterionId[] = [
  'cost',
  'speed',
  'risk',
  'reversibility',
] as const;

export const MATRIX_OPTION_ORDER: readonly MatrixOptionId[] = [
  'optionA',
  'optionB',
  'optionC',
] as const;

export const clampWeight = (value: unknown, fallback = 3): number => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(5, Math.round(num)));
};

export const clampScore = (value: unknown, fallback = 6): number => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(1, Math.min(10, Math.round(num)));
};

export interface ScoredMatrixOption {
  id: MatrixOptionId;
  label?: string;
  scores: Record<MatrixCriterionId, number>;
  weightedBreakdown: Record<MatrixCriterionId, number>;
  total: number;
  maxTotal: number;
}

export interface ScoredMatrixResult {
  criteria: MatrixCriterion[];
  options: ScoredMatrixOption[];
  maxTotal: number;
  leaderId: MatrixOptionId | null;
}

/**
 * Computes weighted totals across options (`sum(weight_i * score_o_i)`) and identifies the leading
 * option in real time as the user moves 0..5 criterion sliders.
 */
export const scoreMatrix = (
  matrix: DecisionMatrix,
  weightOverrides: Partial<Record<MatrixCriterionId, number>> = {}
): ScoredMatrixResult => {
  const criteria: MatrixCriterion[] = MATRIX_CRITERIA_ORDER.map((id) => {
    const existing = matrix.criteria.find((item) => item.id === id);
    const override = weightOverrides[id];
    const weight = override !== undefined ? clampWeight(override) : clampWeight(existing?.weight, 3);
    return { id, weight };
  });

  const maxTotal = criteria.reduce((sum, item) => sum + item.weight * 10, 0);

  const options: ScoredMatrixOption[] = matrix.options.map((opt) => {
    const scores = {} as Record<MatrixCriterionId, number>;
    const weightedBreakdown = {} as Record<MatrixCriterionId, number>;
    let total = 0;
    for (const criterion of criteria) {
      const s = clampScore(opt.scores?.[criterion.id], 5);
      scores[criterion.id] = s;
      const weighted = criterion.weight * s;
      weightedBreakdown[criterion.id] = weighted;
      total += weighted;
    }
    return {
      id: opt.id,
      ...(opt.label ? { label: opt.label } : {}),
      scores,
      weightedBreakdown,
      total,
      maxTotal,
    };
  });

  let leaderId: MatrixOptionId | null = null;
  let bestScore = 0;
  if (maxTotal > 0) {
    for (const opt of options) {
      if (opt.total > bestScore) {
        bestScore = opt.total;
        leaderId = opt.id;
      }
    }
  }

  return {
    criteria,
    options,
    maxTotal,
    leaderId,
  };
};

/** Builds a deterministic baseline Decision Matrix when no custom LLM matrix scores were returned. */
export const buildDefaultDecisionMatrix = (labels?: {
  optionA?: string;
  optionB?: string;
  optionC?: string;
}): DecisionMatrix => ({
  criteria: [
    { id: 'cost', weight: 3 },
    { id: 'speed', weight: 4 },
    { id: 'risk', weight: 4 },
    { id: 'reversibility', weight: 3 },
  ],
  options: [
    {
      id: 'optionA',
      ...(labels?.optionA ? { label: labels.optionA } : {}),
      scores: { cost: 5, speed: 8, risk: 4, reversibility: 4 },
    },
    {
      id: 'optionB',
      ...(labels?.optionB ? { label: labels.optionB } : {}),
      scores: { cost: 8, speed: 7, risk: 8, reversibility: 9 },
    },
    {
      id: 'optionC',
      ...(labels?.optionC ? { label: labels.optionC } : {}),
      scores: { cost: 9, speed: 3, risk: 6, reversibility: 8 },
    },
  ],
});

/** Builds a complete 6-hat ordered array using provided insights or localized defaults. */
export const buildDefaultThinkingHats = (
  insights: Partial<Record<ThinkingHatId, string>>,
  defaults: Record<ThinkingHatId, string>
): ThinkingHatNote[] =>
  HAT_ORDER.map((id) => ({
    id,
    insight:
      typeof insights[id] === 'string' && insights[id]!.trim().length > 0
        ? insights[id]!.trim()
        : defaults[id],
  }));
