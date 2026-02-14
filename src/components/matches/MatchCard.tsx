'use client';

import { X, Check, Phone } from 'lucide-react';

interface Match {
  id: string;
  wish_id: string;
  vehicle_id: string;
  score: number;
  match_type: string;
  created_at: string;
  wish: {
    id: string;
    customer_name: string;
    criteria_summary: string;
    status: string;
  };
  vehicle: {
    id: string;
    year: number;
    make: string;
    model: string;
    trim?: string;
    price: number;
    mileage: number;
    color?: string;
    body_type?: string;
    transmission?: string;
    fuel_type?: string;
  };
}

interface MatchCardProps {
  match: Match;
  onDismiss: (id: string) => void;
  onFulfill: (id: string) => void;
}

export function MatchCard({ match, onDismiss, onFulfill }: MatchCardProps) {
  const score = Math.round(match.score);

  // Determine score color
  const getScoreColor = () => {
    if (score >= 85) return 'text-green-400';
    if (score >= 70) return 'text-amber-400';
    return 'text-slate-400';
  };

  const getScoreBgColor = () => {
    if (score >= 85) return 'bg-green-500/20';
    if (score >= 70) return 'bg-amber-500/20';
    return 'bg-slate-700';
  };

  const getScoreBorderColor = () => {
    if (score >= 85) return 'border-green-500/30';
    if (score >= 70) return 'border-amber-500/30';
    return 'border-slate-600';
  };

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-800 hover:border-slate-700 transition-all overflow-hidden">
      {/* Header with Score */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-start gap-4">
          {/* Score Circle */}
          <div className={`flex-shrink-0 w-16 h-16 rounded-full ${getScoreBgColor()} border-2 ${getScoreBorderColor()} flex items-center justify-center`}>
            <div className="text-center">
              <div className={`text-xl font-bold ${getScoreColor()}`}>{score}</div>
              <div className="text-xs text-slate-400">%</div>
            </div>
          </div>

          {/* Vehicle Info */}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white">
              {match.vehicle.year} {match.vehicle.make} {match.vehicle.model}
              {match.vehicle.trim && <span className="text-slate-400 font-normal"> {match.vehicle.trim}</span>}
            </h3>
            <p className="text-slate-400 text-sm mt-1">
              ${match.vehicle.price.toLocaleString()} • {match.vehicle.mileage.toLocaleString()} miles
            </p>
            {match.vehicle.color && (
              <p className="text-slate-500 text-xs mt-1">Color: {match.vehicle.color}</p>
            )}
          </div>

          {/* Match Type Badge */}
          <div className="flex-shrink-0">
            <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
              match.match_type === 'exact' ? 'bg-green-500/20 text-green-400' :
              match.match_type === 'close' ? 'bg-blue-500/20 text-blue-400' :
              'bg-slate-700 text-slate-300'
            }`}>
              {match.match_type.charAt(0).toUpperCase() + match.match_type.slice(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Customer Info */}
      <div className="px-4 py-3 bg-slate-800/50 border-b border-slate-800">
        <p className="text-slate-400 text-sm">Customer</p>
        <p className="text-white font-semibold">{match.wish.customer_name}</p>
        <p className="text-slate-500 text-sm mt-1 line-clamp-2">{match.wish.criteria_summary}</p>
      </div>

      {/* Vehicle Details */}
      <div className="px-4 py-3 text-sm text-slate-400 space-y-1">
        {match.vehicle.body_type && (
          <p>Body Type: <span className="text-slate-300">{match.vehicle.body_type}</span></p>
        )}
        {match.vehicle.transmission && (
          <p>Transmission: <span className="text-slate-300">{match.vehicle.transmission}</span></p>
        )}
        {match.vehicle.fuel_type && (
          <p>Fuel: <span className="text-slate-300">{match.vehicle.fuel_type}</span></p>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-4 border-t border-slate-800 flex gap-2">
        <button
          onClick={() => alert('Contact customer feature coming soon')}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-3 rounded flex items-center justify-center gap-2 transition-colors text-sm"
        >
          <Phone className="w-4 h-4" />
          Contact
        </button>
        <button
          onClick={() => onFulfill(match.id)}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-3 rounded flex items-center justify-center gap-2 transition-colors text-sm"
        >
          <Check className="w-4 h-4" />
          Fulfill
        </button>
        <button
          onClick={() => onDismiss(match.id)}
          className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-3 rounded flex items-center justify-center gap-2 transition-colors text-sm"
        >
          <X className="w-4 h-4" />
          Dismiss
        </button>
      </div>
    </div>
  );
}
