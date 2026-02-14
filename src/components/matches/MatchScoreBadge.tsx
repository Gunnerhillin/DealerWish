'use client';

interface MatchScoreBadgeProps {
  score: number;
  matchType: string;
}

export function MatchScoreBadge({ score, matchType }: MatchScoreBadgeProps) {
  const getScoreColor = () => {
    if (matchType === 'exact') return 'text-green-400';
    if (matchType === 'close') return 'text-amber-400';
    return 'text-slate-400';
  };

  const getScoreBgColor = () => {
    if (matchType === 'exact') return 'bg-green-500/20 border-green-500/30';
    if (matchType === 'close') return 'bg-amber-500/20 border-amber-500/30';
    return 'bg-slate-700 border-slate-600';
  };

  const getTypeLabel = () => {
    if (matchType === 'exact') return 'Exact';
    if (matchType === 'close') return 'Close';
    return 'Partial';
  };

  const roundedScore = Math.round(score);

  return (
    <div className={`flex flex-col items-center gap-1 p-2 rounded border ${getScoreBgColor()}`}>
      <div className={`text-sm font-bold ${getScoreColor()}`}>
        {roundedScore}%
      </div>
      <div className="text-xs text-slate-400">
        {getTypeLabel()}
      </div>
    </div>
  );
}
