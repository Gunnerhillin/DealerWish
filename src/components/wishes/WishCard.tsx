'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
// Badge is a simple inline span component

interface Wish {
  id: string;
  customer_name: string;
  make?: string | null;
  model?: string | null;
  year_min?: number | null;
  year_max?: number | null;
  budget_max?: number | null;
  mileage_max?: number | null;
  color_preference?: string | null;
  body_type?: string | null;
  vehicle_condition?: 'new' | 'used' | null;
  status: 'active' | 'fulfilled' | 'archived';
  source: 'manual' | 'desk_log';
  created_at: string;
  match_count?: number;
  best_match_type?: string;
}

interface WishCardProps {
  wish: Wish & { match_count: number; best_match_type?: string };
}

export function WishCard({ wish }: WishCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-900/30 text-emerald-300 border-emerald-800';
      case 'fulfilled':
        return 'bg-blue-900/30 text-blue-300 border-blue-800';
      case 'archived':
        return 'bg-slate-700/30 text-slate-400 border-slate-600';
      default:
        return 'bg-slate-700/30 text-slate-400 border-slate-600';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getMatchColor = (matchType?: string) => {
    switch (matchType) {
      case 'excellent':
        return 'bg-emerald-900/30 text-emerald-300 border-emerald-800';
      case 'good':
        return 'bg-amber-900/30 text-amber-300 border-amber-800';
      case 'fair':
        return 'bg-blue-900/30 text-blue-300 border-blue-800';
      default:
        return 'bg-slate-700/30 text-slate-400 border-slate-600';
    }
  };

  const vehicleDisplay = wish.make && wish.model
    ? `${wish.make} ${wish.model}`
    : wish.make
    ? wish.make
    : 'Any vehicle';

  const yearDisplay = wish.year_min && wish.year_max
    ? `${wish.year_min} - ${wish.year_max}`
    : wish.year_min
    ? `${wish.year_min} or newer`
    : wish.year_max
    ? `${wish.year_max} or older`
    : 'Any year';

  const budgetDisplay = wish.budget_max
    ? `Up to $${wish.budget_max.toLocaleString()}`
    : 'No budget set';

  const mileageDisplay = wish.mileage_max
    ? `Under ${wish.mileage_max.toLocaleString()} mi`
    : 'No limit';

  const createdDate = formatDistanceToNow(new Date(wish.created_at), {
    addSuffix: true,
  });

  return (
    <Link href={`/wishes/${wish.id}`}>
      <div className="h-full p-5 rounded-lg bg-slate-800 border border-slate-700 hover:border-slate-600 hover:bg-slate-750 transition-all cursor-pointer shadow-sm hover:shadow-md">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-1">
              {wish.customer_name}
            </h3>
            <p className="text-sm text-slate-400">{vehicleDisplay}</p>
          </div>
          <span className={`ml-2 flex-shrink-0 px-2 py-0.5 rounded border text-xs font-medium ${getStatusColor(wish.status)}`}>
            {getStatusLabel(wish.status)}
          </span>
        </div>

        {/* Vehicle details grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Year
            </p>
            <p className="text-sm text-slate-300">{yearDisplay}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Budget
            </p>
            <p className="text-sm text-slate-300">{budgetDisplay}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Mileage
            </p>
            <p className="text-sm text-slate-300">{mileageDisplay}</p>
          </div>
          {(wish.color_preference || wish.body_type) && (
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Preferences
              </p>
              <p className="text-sm text-slate-300">
                {[wish.color_preference, wish.body_type].filter(Boolean).join(', ')}
              </p>
            </div>
          )}
        </div>

        {/* Badges row */}
        <div className="flex items-center gap-2 flex-wrap">
          {wish.match_count > 0 && (
            <span className={`px-2 py-0.5 rounded border text-xs font-medium ${getMatchColor(wish.best_match_type)}`}>
              {wish.match_count} {wish.match_count === 1 ? 'match' : 'matches'}
            </span>
          )}
          {wish.match_count === 0 && (
            <span className="px-2 py-0.5 rounded border text-xs font-medium bg-slate-700/30 text-slate-400 border-slate-600">
              No matches yet
            </span>
          )}
          {wish.vehicle_condition && (
            <span className={`px-2 py-0.5 rounded border text-xs font-medium ${
              wish.vehicle_condition === 'new'
                ? 'bg-green-900/30 text-green-300 border-green-800'
                : 'bg-amber-900/30 text-amber-300 border-amber-800'
            }`}>
              {wish.vehicle_condition === 'new' ? 'New' : 'Used'}
            </span>
          )}
          <span className="px-2 py-0.5 rounded border text-xs font-medium bg-slate-700/30 text-slate-400 border-slate-600">
            {wish.source === 'desk_log' ? 'Desk Log' : 'Manual'}
          </span>
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-700">
          <p className="text-xs text-slate-500">{createdDate}</p>
        </div>
      </div>
    </Link>
  );
}
