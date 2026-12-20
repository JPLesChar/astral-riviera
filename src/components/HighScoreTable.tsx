import React, { useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { HighScoreEntry } from '../game/types';

interface HighScoreTableProps {
  scores: HighScoreEntry[];
  highlightedId?: string | null;
  onResetScores: () => void;
  onRefreshScores?: () => void;
  onViewAll?: () => void;
  syncNotice?: string | null;
  isGlobalSync?: boolean;
  compact?: boolean;
}

export const HighScoreTable: React.FC<HighScoreTableProps> = ({
  scores,
  highlightedId,
  onResetScores,
  onRefreshScores,
  onViewAll,
  syncNotice,
  isGlobalSync = false,
  compact = false,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const visibleScores = compact ? scores.slice(0, 5) : scores;
  const hasMoreScores = compact && scores.length > 5;

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between pb-2.5 border-b border-[#E6B85C]/25">
        <h2 className="font-display text-lg tracking-wide text-[#FFD166]">
          Hall of Fame
        </h2>

        {isGlobalSync ? (
          onRefreshScores ? (
            <button
              type="button"
              onClick={onRefreshScores}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F6EBD4]/65 transition-colors hover:text-[#FFD166] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Refresh
            </button>
          ) : null
        ) : !confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F6EBD4]/65 transition-colors hover:text-[#FFD166] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetScores();
                setConfirmReset(false);
              }}
              className="rounded px-2 py-1 text-xs font-semibold text-[#FFF9EC] bg-[#F25444] hover:bg-[#ff6657] transition-colors whitespace-nowrap shrink-0"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded px-2 py-1 text-xs font-medium text-[#F6EBD4]/70 hover:text-[#F6EBD4] transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {visibleScores.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#F6EBD4]/60">
          No recorded voyages yet. Launch a ball to claim the top rank.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6B85C]/15 text-[11px] font-medium text-[#E6B85C]/70">
                <th className="py-2 pr-2 font-medium">#</th>
                <th className="py-2 pr-3 font-medium">Pilot</th>
                <th className="py-2 pr-3 font-medium">Rank</th>
                <th className="py-2 text-right font-medium">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6B85C]/10 text-sm">
              {visibleScores.map((entry, idx) => {
                const isHighlighted = entry.id === highlightedId;
                return (
                  <tr
                    key={entry.id}
                    className={
                      isHighlighted
                        ? 'bg-[#FFD166]/12 text-[#FFD166]'
                        : 'text-[#F6EBD4]/85'
                    }
                  >
                    <td className="py-1.5 pr-2 font-mono tabular-nums text-xs text-[#E6B85C]/60">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 pr-3 font-mono font-bold tracking-wider text-[#FFF9EC]">
                      {entry.initials}
                    </td>
                    <td className="py-1.5 pr-3 text-xs text-[#F6EBD4]/65 whitespace-nowrap">
                      {entry.rank}
                    </td>
                    <td className="py-1.5 text-right font-mono tabular-nums font-semibold text-[#FFD166]">
                      {entry.score.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(hasMoreScores || syncNotice) && (
        <div className="mt-2.5 flex items-center justify-between gap-3 text-[11px] text-[#F6EBD4]/60">
          <span>{syncNotice ?? ''}</span>
          {hasMoreScores && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="font-semibold text-[#FFD166] hover:text-[#ffe092] whitespace-nowrap shrink-0"
            >
              View Top {scores.length}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
