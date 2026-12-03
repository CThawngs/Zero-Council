'use client';

/**
 * Inline Council Synthesis & 3-Framework inspector inside BotSettingsPanel so users can synthesize
 * decisions and explore Scenarios, Six Thinking Hats, and Weighted Decision Matrix without leaving chat.
 */

import React from 'react';
import { AlertCircle, ExternalLink, KeyRound, Loader2, Sparkles } from 'lucide-react';
import { USER_HANDLE } from '../../chat/engine';
import { extractReadableSummary } from '../../chat/conclusion';
import { useApp } from '../../context/AppContext';
import FrameworkPanel from '../FrameworkPanel';
import type { ChatRoomState } from './useBotSettingsStore';

export const RoomSynthesisTab: React.FC<{ room: ChatRoomState }> = ({ room }) => {
  const {
    currentSession,
    isDeliberating,
    conclusionError,
    clearConclusionError,
    openRoomConclusion,
    wrapUpRoom,
    setCurrentView,
    t,
  } = useApp();

  const advisorTurns = room.messages.filter((msg) => msg.authorId !== USER_HANDLE).length;
  const hasConcluded =
    currentSession.id !== 'empty' &&
    currentSession.rounds.length > 0 &&
    Boolean(currentSession.summary.trim());
  const round = currentSession.rounds[currentSession.rounds.length - 1];
  const summaryText = hasConcluded
    ? extractReadableSummary(round?.chair.summary, currentSession.summary)
    : '';

  return (
    <section data-bot-settings-synthesis className="space-y-4">
      <div className="rounded-2xl border border-brass/35 bg-brass/5 p-4">
        <p className="text-xs leading-relaxed text-ink">{t.summaryConclusionBody}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            data-bot-settings-synthesize-btn
            disabled={isDeliberating || advisorTurns === 0}
            onClick={() => openRoomConclusion({ stayInRoom: true })}
            className="button-primary min-h-11 flex-1 justify-center px-3 text-xs disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isDeliberating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t.conclusionGenerating}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{t.summaryConclusionOpen}</span>
              </>
            )}
          </button>

          {advisorTurns > 0 && (
            <button
              type="button"
              onClick={wrapUpRoom}
              className="button-secondary min-h-11 justify-center px-3 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.chatWrapUp}</span>
            </button>
          )}
        </div>
        {advisorTurns === 0 && (
          <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">{t.summaryEmpty}</p>
        )}
      </div>

      {conclusionError && !isDeliberating && (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/45 bg-terracotta/10 p-3.5 text-xs leading-relaxed text-ink"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-semibold text-ink">{t.conclusionFailedBanner}</p>
              {(conclusionError.reason === 'missing-key' ||
                conclusionError.reason === 'provider-auth') && (
                <button
                  type="button"
                  onClick={() => {
                    clearConclusionError();
                    setCurrentView('api-keys');
                  }}
                  className="button-primary min-h-9 justify-center px-3 py-1.5 text-xs"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.turnConnectApiKey}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {hasConcluded && round && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brass">
                {t.chairSummaryLabel}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{summaryText}</p>
            </div>
            {round.chair.dissent && (
              <div className="border-t border-border pt-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t.chairDissentLabel}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{round.chair.dissent}</p>
              </div>
            )}
            {round.chair.recommendation && (
              <div className="rounded-xl border border-sage/35 bg-sage/10 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink">
                  {t.chairRecommendationLabel}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink">
                  {round.chair.recommendation}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setCurrentView('session-concluded')}
              className="button-quiet min-h-9 w-full justify-center text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.concludedTitle}</span>
            </button>
          </div>

          <FrameworkPanel round={round} session={currentSession} t={t} compact />
        </div>
      )}
    </section>
  );
};
