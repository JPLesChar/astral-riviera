import React, { useState } from 'react';
import { Shield, Zap, AlertTriangle, Pause, Play, Volume2 } from 'lucide-react';
import { TableHUDState, HighScoreEntry, SoundMode } from '../game/types';
import { HighScoreTable } from './HighScoreTable';

const BACKGLASS_ART_URL = '/src/assets/images/astral_backglass_art_1797765411338.jpg';

interface ScoreboardPanelProps {
  hud: TableHUDState;
  highScores: HighScoreEntry[];
  highlightedScoreId: string | null;
  isGlobalSync: boolean;
  syncNotice?: string | null;
  soundMode: SoundMode;
  onChangeSoundMode: (mode: SoundMode) => void;
  onViewAllScores?: () => void;
  onResetScores: () => void;
  onRefreshScores: () => void;
  onFlipperDown: (side: 'left' | 'right') => void;
  onFlipperUp: (side: 'left' | 'right') => void;
  onPlungerStart: () => void;
  onPlungerRelease: () => void;
  onNudge: (dir: 'left' | 'right' | 'up') => void;
  onTogglePause: () => void;
}

export const ScoreboardPanel: React.FC<ScoreboardPanelProps> = ({
  hud,
  highScores,
  highlightedScoreId,
  isGlobalSync,
  syncNotice,
  soundMode,
  onChangeSoundMode,
  onViewAllScores,
  onResetScores,
  onRefreshScores,
  onFlipperDown,
  onFlipperUp,
  onPlungerStart,
  onPlungerRelease,
  onNudge,
  onTogglePause,
}) => {
  const [backglassFailed, setBackglassFailed] = useState(false);

  const missionPct = Math.min(100, Math.round((hud.mission.progress / hud.mission.goal) * 100));
  const bestScore = highScores[0]?.score ?? 0;

  // Classic 6-digit electromechanical score reels + 100K/1M rollover indicator
  const displayScore = hud.score % 1000000;
  const rolloverCount = Math.floor(hud.score / 1000000);
  const reelDigits = String(displayScore).padStart(6, '0').split('');

  return (
    <aside className="flex flex-col gap-4 rounded-xl border brass-frame bg-[#1B132A] p-4 halftone-surface">
      {/* 1960s Painted Backglass Illustration Window */}
      <div className="relative h-32 w-full overflow-hidden rounded-lg border border-[#E6B85C]/40 bg-gradient-to-br from-[#2B1740] via-[#1C122D] to-[#120D1D]">
        {!backglassFailed ? (
          <img
            src={BACKGLASS_ART_URL}
            alt="Glamorous 1960s space travelers watching a gleaming finned rocket soar past a golden ringed planet"
            referrerPolicy="no-referrer"
            onError={() => setBackglassFailed(true)}
            className="h-full w-full object-cover object-[center_32%] scale-[1.14]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#351B42] to-[#140D22]">
            <span className="font-display text-xl tracking-wide text-[#FFD166]">
              Astral Riviera
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#140D22]/90 via-[#140D22]/25 to-transparent" />
        <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
          <span className="font-display text-xl tracking-wide text-[#FFD166] drop-shadow">
            Astral Riviera
          </span>
          <span className="font-mono text-[10px] font-bold text-[#F6EBD4]/85 tabular-nums">
            BEST {bestScore.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Physical 1960s Rotating Score Reels */}
      <div className="rounded-lg border border-[#E6B85C]/35 bg-[#120C1E] p-3">
        <div className="flex items-center justify-between text-[11px] text-[#E6B85C]/80 mb-2">
          <span>Mechanical Score Reels</span>
          <span className="font-mono tabular-nums text-[#F6EBD4]/80">
            {rolloverCount > 0 ? `+${rolloverCount}M Rollover` : hud.rank}
          </span>
        </div>

        <div className="grid grid-cols-6 gap-1.5" aria-label={`Score ${hud.score.toLocaleString()}`}>
          {reelDigits.map((digit, idx) => (
            <div
              key={idx}
              className="score-reel-drum flex h-11 items-center justify-center rounded border border-[#241633] font-mono text-2xl font-bold text-[#140D22] tabular-nums select-none"
            >
              {digit}
            </div>
          ))}
        </div>

        {/* Frosted-Glass Backglass Indicator Lamps */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
          <div className="rounded py-1.5 px-1 backglass-lamp-lit">
            <div className="text-[8px] opacity-75 leading-none">BALL</div>
            <div className="font-mono text-xs tabular-nums leading-tight mt-0.5">
              {hud.ballNumber}/{hud.maxBalls}
            </div>
          </div>

          <div className="rounded py-1.5 px-1 backglass-lamp-teal">
            <div className="text-[8px] opacity-80 leading-none">CREDITS</div>
            <div className="font-mono text-xs tabular-nums leading-tight mt-0.5">
              {hud.credits}
            </div>
          </div>

          <div
            className={`rounded py-1.5 px-1 ${
              hud.matchWon
                ? 'backglass-lamp-lit'
                : hud.matchNumber !== null
                  ? 'backglass-lamp-coral'
                  : 'backglass-lamp-off'
            }`}
          >
            <div className="text-[8px] opacity-80 leading-none">MATCH</div>
            <div className="font-mono text-xs tabular-nums leading-tight mt-0.5">
              {hud.matchNumber !== null ? String(hud.matchNumber).padStart(2, '0') : '--'}
            </div>
          </div>

          <div
            className={`rounded py-1.5 px-1 ${
              hud.overdriveTimer > 0
                ? 'backglass-lamp-teal'
                : hud.multiplier > 1
                  ? 'backglass-lamp-lit'
                  : 'backglass-lamp-off'
            }`}
          >
            <div className="text-[8px] opacity-80 leading-none">BONUS</div>
            <div className="font-mono text-xs tabular-nums leading-tight mt-0.5">
              {hud.overdriveTimer > 0 ? `${hud.multiplier * 2}X` : `${hud.multiplier}X`}
            </div>
          </div>
        </div>

        {/* Classic Backglass Status Lamps Row */}
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[9px] font-bold tracking-wide">
          <div
            className={`rounded py-1 px-1 ${
              hud.extraBalls > 0 || hud.ballSaverTimer > 0
                ? 'backglass-lamp-lit'
                : 'backglass-lamp-off'
            }`}
          >
            {hud.extraBalls > 0 ? `SHOOT AGAIN +${hud.extraBalls}` : 'SHOOT AGAIN'}
          </div>
          <div
            className={`rounded py-1 px-1 ${
              hud.specialLit ? 'backglass-lamp-teal' : 'backglass-lamp-off'
            }`}
          >
            SPECIAL
          </div>
          <div
            className={`rounded py-1 px-1 ${
              hud.isTilted ? 'backglass-lamp-coral' : 'backglass-lamp-off'
            }`}
          >
            TILT
          </div>
        </div>

        {(hud.calloutTimer > 0 || hud.comboCount >= 2 || hud.overdriveTimer > 0 || hud.skillShotActive) && (
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E6B85C]/20 pt-2 text-xs font-medium">
            <span className="text-[#36C9C6] truncate">
              {hud.calloutTimer > 0
                ? hud.lastCallout
                : hud.skillShotActive
                  ? `Skill Shot: Lane ${['A', 'B', 'C'][hud.skillShotLane]}`
                  : hud.overdriveTimer > 0
                    ? `Starlight Double: ${Math.ceil(hud.overdriveTimer)}s`
                    : ''}
            </span>
            {hud.comboCount >= 2 && (
              <span className="font-mono tabular-nums text-[#FFD166] shrink-0">
                {hud.comboCount}X Combo
              </span>
            )}
          </div>
        )}
      </div>

      {/* Grand Tour Itinerary & Star Reserve */}
      <div className="flex flex-col gap-1.5 pb-3 border-b border-[#E6B85C]/20">
        <div className="flex items-center justify-between text-[11px] text-[#E6B85C]/80">
          <span>Grand Tour Itinerary</span>
          <span className="font-mono tabular-nums">
            Bonus {hud.bonusLadderValue.toLocaleString()} · Cleared {hud.mission.completedCount}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-lg tracking-wide text-[#F6EBD4]">
            {hud.mission.name}
          </h3>
          <span className="font-mono text-xs tabular-nums text-[#FFD166]">
            {hud.mission.progress}/{hud.mission.goal}
          </span>
        </div>
        <p className="text-xs text-[#F6EBD4]/65">{hud.mission.objective}</p>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#120D1D]">
          <div
            className="h-full bg-[#F25444] transition-[width] duration-200"
            style={{ width: `${missionPct}%` }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#F6EBD4]/70">
          <span>Star Reserve {hud.fuelLevel > 0 ? '(1.25X Active)' : '(Empty)'}</span>
          <span className="font-mono tabular-nums text-[#36C9C6]">
            {Math.round(hud.fuelLevel)}%
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#120D1D]">
          <div
            className={`h-full transition-[width] duration-200 ${
              hud.fuelLevel < 30 ? 'bg-[#F25444]' : 'bg-[#36C9C6]'
            }`}
            style={{ width: `${Math.round(hud.fuelLevel)}%` }}
          />
        </div>
      </div>

      {/* Physical Playfield Safety Systems (Non-Hue-Only Labels) */}
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div
          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
            hud.ballSaverTimer > 0 || hud.centerPostTimer > 0
              ? 'border-[#FFD166]/45 bg-[#FFD166]/10 text-[#FFD166]'
              : 'border-[#E6B85C]/15 bg-[#120D1D]/70 text-[#F6EBD4]/45'
          }`}
        >
          <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">
            {hud.centerPostTimer > 0
              ? `Post ${Math.ceil(hud.centerPostTimer)}s`
              : hud.ballSaverTimer > 0
                ? `Save ${Math.ceil(hud.ballSaverTimer)}s`
                : 'Post Down'}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
            hud.kickbackLit
              ? 'border-[#36C9C6]/45 bg-[#36C9C6]/10 text-[#36C9C6]'
              : 'border-[#E6B85C]/15 bg-[#120D1D]/70 text-[#F6EBD4]/45'
          }`}
        >
          <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">
            {hud.kickbackLit ? 'Kick Ready' : 'Kick Spent'}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
            hud.isTilted
              ? 'border-[#F25444]/60 bg-[#F25444]/20 text-[#FFBEB3]'
              : hud.tiltWarnings > 0
                ? 'border-[#FFD166]/50 bg-[#FFD166]/10 text-[#FFD166]'
                : 'border-[#E6B85C]/15 bg-[#120D1D]/70 text-[#F6EBD4]/60'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">
            {hud.isTilted ? 'TILT' : `Tilt ${hud.tiltWarnings}/3`}
          </span>
        </div>
      </div>

      {/* Sound Engine Selector & Cabinet Controls */}
      <div className="flex flex-col gap-2.5 pb-3 border-b border-[#E6B85C]/20">
        <div className="flex items-center justify-between gap-2 text-xs text-[#F6EBD4]/75">
          <div className="inline-flex items-center gap-1.5">
            <Volume2 className="h-3.5 w-3.5 text-[#E6B85C]" aria-hidden="true" />
            <span>Audio Profile</span>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[#120D1D] p-0.5 border border-[#E6B85C]/20">
            <button
              type="button"
              onClick={() => onChangeSoundMode('em')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                soundMode === 'em'
                  ? 'bg-[#E6B85C] text-[#140D22]'
                  : 'text-[#F6EBD4]/65 hover:text-[#F6EBD4]'
              }`}
            >
              Mechanical
            </button>
            <button
              type="button"
              onClick={() => onChangeSoundMode('combo')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                soundMode === 'combo'
                  ? 'bg-[#36C9C6] text-[#140D22]'
                  : 'text-[#F6EBD4]/65 hover:text-[#F6EBD4]'
              }`}
            >
              Steel Bell
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#E6B85C]/80">
          <span>Cabinet Controls</span>
          {(hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F6EBD4]/80 hover:text-[#FFD166] transition-colors"
            >
              {hud.gameState === 'PAUSED' ? (
                <>
                  <Play className="h-3 w-3" aria-hidden="true" />
                  Resume (P)
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  Pause (P)
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onPointerDown={() => onFlipperDown('left')}
            onPointerUp={() => onFlipperUp('left')}
            onPointerLeave={() => onFlipperUp('left')}
            className="rounded-lg border border-[#E6B85C]/30 bg-[#251938] py-2 text-xs font-semibold text-[#F6EBD4] active:bg-[#F25444] active:text-[#FFF9EC] transition-colors select-none"
          >
            L Flip
          </button>
          <button
            type="button"
            onClick={() => onNudge('up')}
            className="rounded-lg border border-[#E6B85C]/30 bg-[#251938] py-2 text-xs font-semibold text-[#F6EBD4] hover:bg-[#312149] active:bg-[#FFD166] active:text-[#140D22] transition-colors select-none"
          >
            Nudge
          </button>
          <button
            type="button"
            onPointerDown={onPlungerStart}
            onPointerUp={onPlungerRelease}
            onPointerLeave={onPlungerRelease}
            disabled={!hud.ballInShooter}
            className={`rounded-lg border py-2 text-xs font-bold transition-colors select-none ${
              hud.ballInShooter
                ? 'border-[#F25444] bg-[#F25444]/25 text-[#FFD166] active:bg-[#F25444] active:text-[#FFF9EC]'
                : 'border-[#E6B85C]/15 bg-[#120D1D]/60 text-[#F6EBD4]/30 cursor-not-allowed'
            }`}
          >
            Launch
          </button>
          <button
            type="button"
            onPointerDown={() => onFlipperDown('right')}
            onPointerUp={() => onFlipperUp('right')}
            onPointerLeave={() => onFlipperUp('right')}
            className="rounded-lg border border-[#E6B85C]/30 bg-[#251938] py-2 text-xs font-semibold text-[#F6EBD4] active:bg-[#F25444] active:text-[#FFF9EC] transition-colors select-none"
          >
            R Flip
          </button>
        </div>
        <p className="text-[11px] text-[#F6EBD4]/50">
          Z / Left · / / Right · Hold Space to launch · X or Up to nudge
        </p>
      </div>

      {/* High Score Hall of Fame */}
      <HighScoreTable
        scores={highScores}
        highlightedId={highlightedScoreId}
        isGlobalSync={isGlobalSync}
        syncNotice={syncNotice}
        onViewAll={onViewAllScores}
        onResetScores={onResetScores}
        onRefreshScores={onRefreshScores}
        compact
      />
    </aside>
  );
};
