import React, { useEffect, useRef, useState } from 'react';
import { PinballEngine } from '../game/physics';
import { renderPinballTable } from '../game/renderer';
import { TABLE_HEIGHT, TABLE_WIDTH } from '../game/tableLayout';
import { TableHUDState } from '../game/types';
import { getLastInitials, INITIALS_MAX_LENGTH } from '../game/storage';

const TITLE_EMBLEM_URL = '/src/assets/images/astral_title_emblem_1797765413730.jpg';

interface PinballCanvasProps {
  engineRef: React.MutableRefObject<PinballEngine>;
  hud: TableHUDState;
  qualifiesForHighScore: boolean;
  hasSavedScore: boolean;
  saveConfirmationText?: string | null;
  onStartGame: () => void;
  onResumeGame: () => void;
  onSaveScore: (initials: string) => void;
  onFlipperDown: (side: 'left' | 'right') => void;
  onFlipperUp: (side: 'left' | 'right') => void;
  onPlungerStart: () => void;
  onPlungerRelease: () => void;
}

export const PinballCanvas: React.FC<PinballCanvasProps> = ({
  engineRef,
  hud,
  qualifiesForHighScore,
  hasSavedScore,
  saveConfirmationText,
  onStartGame,
  onResumeGame,
  onSaveScore,
  onFlipperDown,
  onFlipperUp,
  onPlungerStart,
  onPlungerRelease,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [initials, setInitials] = useState<string>(() => getLastInitials());
  const [emblemFailed, setEmblemFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = TABLE_WIDTH * dpr;
    canvas.height = TABLE_HEIGHT * dpr;

    let rafId = 0;
    const startTime = performance.now();

    const draw = (now: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      renderPinballTable(ctx, engineRef.current, (now - startTime) / 1000);
      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [engineRef]);

  // Direct canvas pointer controls for touch & mouse
  const activePointerSides = useRef<Map<number, 'left' | 'right' | 'plunger'>>(new Map());

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.gameState !== 'PLAYING') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    e.currentTarget.setPointerCapture(e.pointerId);

    // Right shooter lane area when ball is waiting to launch
    if (hud.ballInShooter && relX > 0.85 && relY > 0.5) {
      activePointerSides.current.set(e.pointerId, 'plunger');
      onPlungerStart();
      return;
    }

    const side = relX < 0.5 ? 'left' : 'right';
    activePointerSides.current.set(e.pointerId, side);
    onFlipperDown(side);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const role = activePointerSides.current.get(e.pointerId);
    if (!role) return;
    activePointerSides.current.delete(e.pointerId);
    if (role === 'plunger') {
      onPlungerRelease();
    } else {
      onFlipperUp(role);
    }
  };

  const handleInitialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveScore(initials);
  };

  return (
    <div className="relative flex items-center justify-center rounded-2xl border-2 brass-frame bg-[#181026] p-1.5">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        className="block h-full w-full max-h-[calc(100dvh-11rem)] lg:max-h-[calc(100dvh-5.5rem)] aspect-[520/860] rounded-xl touch-none select-none cursor-pointer"
      />

      {/* Animated 1960s EM Bonus Ladder Countdown Toast */}
      {hud.bonusSummary && hud.gameState === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-x-6 top-1/3 rounded-xl border border-[#E6B85C]/70 bg-[#181026]/95 p-4 text-center shadow-2xl">
          <div className="font-display text-xl tracking-wide text-[#FFD166]">
            Bonus Countdown
          </div>
          <div className="mt-1 font-mono text-xs text-[#F6EBD4]/80 tabular-nums">
            {hud.bonusSummary.baseBonus.toLocaleString()} × {hud.bonusSummary.multiplier}X
            {hud.bonusCountdownActive ? ` · Step ${hud.bonusSummary.remainingSteps}` : ''}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#36C9C6] tabular-nums">
            +{hud.bonusSummary.total.toLocaleString()}
          </div>
        </div>
      )}

      {/* Title Menu Overlay */}
      {hud.gameState === 'TITLE_MENU' && (
        <div className="absolute inset-1.5 flex flex-col items-center justify-center rounded-xl bg-[#120D1D]/88 p-6 text-center backdrop-blur-xs halftone-surface">
          {!emblemFailed ? (
            <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-[#E6B85C]/70 shadow-xl">
              <img
                src={TITLE_EMBLEM_URL}
                alt="Art-deco chrome rocket orbiting a golden ringed planet"
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E6B85C]/70 bg-[#251838]">
              <span className="font-display text-2xl text-[#FFD166]">AR</span>
            </div>
          )}

          <p className="mt-4 text-xs font-medium tracking-wide text-[#36C9C6]">
            Grand Tour Space-Travel Pinball
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-wide text-[#FFD166] text-balance drop-shadow">
            Astral Riviera
          </h1>
          <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#F6EBD4]/80">
            Snap heavy flipper solenoids, ring the steel cabinet bell, climb the diamond bonus ladder, and spin the match wheel for a free replay.
          </p>

          <div className="mt-5 w-full max-w-xs rounded-lg border border-[#E6B85C]/25 bg-[#1C142B]/90 p-3.5 text-left text-xs text-[#F6EBD4]/85 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#E6B85C]/80">Left Flipper</span>
              <span className="font-mono">Z / Left / Tap Left</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#E6B85C]/80">Right Flippers</span>
              <span className="font-mono">/ / Right / Tap Right</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#E6B85C]/80">Plunger Launch</span>
              <span className="font-mono">Hold &amp; Release Space</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#E6B85C]/80">Nudge Table</span>
              <span className="font-mono">X / Up Arrow</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartGame}
            className="mt-6 rounded-lg bg-[#F25444] px-8 py-3 text-sm font-bold text-[#FFF9EC] shadow-lg transition-colors hover:bg-[#ff6657] focus-visible:outline-2 focus-visible:outline-[#FFD166]"
          >
            Start Game
          </button>
        </div>
      )}

      {/* Paused Overlay */}
      {hud.gameState === 'PAUSED' && (
        <div className="absolute inset-1.5 flex flex-col items-center justify-center rounded-xl bg-[#120D1D]/88 p-6 text-center backdrop-blur-xs">
          <h2 className="font-display text-3xl tracking-wide text-[#FFD166]">
            Voyage Paused
          </h2>
          <p className="mt-2 font-mono text-sm text-[#36C9C6] tabular-nums">
            Current Score: {hud.score.toLocaleString()}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onResumeGame}
              className="rounded-lg bg-[#F25444] px-6 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#ff6657]"
            >
              Resume Game
            </button>
            <button
              type="button"
              onClick={onStartGame}
              className="rounded-lg border border-[#E6B85C]/40 bg-[#251938] px-5 py-2.5 text-sm font-semibold text-[#F6EBD4] transition-colors hover:bg-[#32224a]"
            >
              Restart
            </button>
          </div>
        </div>
      )}

      {/* Game Over, 1960s Match Wheel & High Score Entry */}
      {hud.gameState === 'GAME_OVER' && (
        <div className="absolute inset-1.5 flex flex-col items-center justify-center rounded-xl bg-[#120D1D]/92 p-6 text-center backdrop-blur-xs halftone-surface">
          <p className="text-xs font-medium text-[#36C9C6]">End of Voyage</p>
          <h2 className="mt-1 font-display text-4xl tracking-wide text-[#FFD166]">
            Game Over
          </h2>

          <div className="mt-3 font-mono text-3xl font-bold text-[#FFF9EC] tabular-nums">
            {hud.score.toLocaleString()}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#F6EBD4]/75">
            <span>Rank: {hud.rank}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {hud.mission.completedCount} Tours Cleared
            </span>
          </div>

          {/* Authentic 1960s End-of-Game Match Number Wheel */}
          <div className="mt-4 w-full max-w-xs rounded-lg border border-[#E6B85C]/35 bg-[#1B132A] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#E6B85C] font-medium">Match Feature</span>
              <span className="font-mono text-[11px] text-[#F6EBD4]/65 tabular-nums">
                Last Digits {String(Math.floor((hud.score % 100) / 10) * 10).padStart(2, '0')}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-center gap-3">
              <div
                className={`score-reel-drum flex h-12 w-16 items-center justify-center rounded border-2 font-mono text-2xl font-bold text-[#140D22] tabular-nums ${
                  hud.matchWon ? 'border-[#FFD166]' : 'border-[#241633]'
                }`}
              >
                {hud.matchNumber !== null ? String(hud.matchNumber).padStart(2, '0') : '--'}
              </div>
              <div className="text-left text-xs">
                {hud.matchSpinning ? (
                  <span className="font-medium text-[#FFD166]">Spinning drum...</span>
                ) : hud.matchWon ? (
                  <span className="font-bold text-[#36C9C6]">MATCH! +1 Free Credit</span>
                ) : (
                  <span className="text-[#F6EBD4]/65">No match this voyage</span>
                )}
              </div>
            </div>
          </div>

          {qualifiesForHighScore && !hasSavedScore && (
            <form
              onSubmit={handleInitialsSubmit}
              className="mt-4 w-full max-w-xs rounded-xl border border-[#FFD166]/45 bg-[#1C142B] p-4"
            >
              <label
                htmlFor="pilot-initials"
                className="block text-xs font-semibold text-[#FFD166]"
              >
                New Top 10 Record — Enter Initials
              </label>
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  id="pilot-initials"
                  type="text"
                  maxLength={INITIALS_MAX_LENGTH}
                  value={initials}
                  onChange={(e) =>
                    setInitials(
                      e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, '')
                        .slice(0, INITIALS_MAX_LENGTH)
                    )
                  }
                  className="w-24 rounded-lg border border-[#E6B85C]/40 bg-[#120D1D] px-3 py-2 text-center font-mono text-lg font-bold tracking-widest text-[#FFD166] uppercase focus:border-[#FFD166] focus:outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#FFD166] px-4 py-2 text-sm font-bold text-[#140D22] transition-colors hover:bg-[#ffe092]"
                >
                  Save Score
                </button>
              </div>
            </form>
          )}

          {hasSavedScore && (
            <p className="mt-3 max-w-xs text-xs font-semibold text-[#36C9C6]">
              {saveConfirmationText || 'Score recorded in the Hall of Fame.'}
            </p>
          )}

          <button
            type="button"
            onClick={onStartGame}
            className="mt-5 rounded-lg bg-[#F25444] px-7 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#ff6657]"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};
