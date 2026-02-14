'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ArrowLeft, Archive, CheckCircle, RotateCcw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Vehicle {
  id: string;
  year: number;
  make: string;
  model: string;
  price: number;
  mileage: number;
  color?: string;
  body?: string;
  trim?: string;
}

interface Match {
  id: string;
  wish_id: string;
  vehicle_id: string;
  match_score: number;
  match_type: string;
  created_at: string;
  vehicles: Vehicle;
}

interface Wish {
  id: string;
  customer_name: string;
  customer_phone?: string | null;
  customer_email?: string | null;
  make?: string | null;
  model?: string | null;
  year_min?: number | null;
  year_max?: number | null;
  mileage_max?: number | null;
  budget_max?: number | null;
  color_preference?: string | null;
  body_type?: string | null;
  notes?: string | null;
  status: 'active' | 'fulfilled' | 'archived';
  source: 'manual' | 'desk_log';
  created_at: string;
  updated_at: string;
}

export default function WishDetailPage() {
  const params = useParams();
  const router = useRouter();
  const wishId = params.id as string;

  const [wish, setWish] = useState<Wish | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWishDetail();
  }, [wishId]);

  const fetchWishDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/wishes/${wishId}`);
      if (!response.ok) throw new Error('Failed to fetch wish details');
      const data = await response.json();
      setWish(data.wish);
      setMatches(data.matches || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!wish) return;
    setActionLoading(true);
    try {
      const response = await fetch(`/api/wishes/${wishId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error('Failed to update wish');
      const data = await response.json();
      setWish(data.wish || data);
    } catch {
      setError('Failed to update wish status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!confirm('Are you sure you want to archive this wish?')) return;
    setActionLoading(true);
    try {
      const response = await fetch(`/api/wishes/${wishId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to archive');
      router.push('/wishes');
    } catch {
      setError('Failed to archive wish');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (error || !wish) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'Wish not found'}</p>
          <Link href="/wishes" className="text-blue-400 hover:underline">Back to Wishes</Link>
        </div>
      </div>
    );
  }

  const scoreColor = (score: number) =>
    score >= 85 ? 'text-green-400' : score >= 70 ? 'text-amber-400' : 'text-slate-400';
  const scoreBg = (score: number) =>
    score >= 85 ? 'bg-green-500' : score >= 70 ? 'bg-amber-500' : 'bg-slate-500';
  const typeBadge = (type: string) =>
    type === 'exact' ? 'bg-green-500/20 text-green-400 border-green-700' :
    type === 'close' ? 'bg-amber-500/20 text-amber-400 border-amber-700' :
    'bg-slate-500/20 text-slate-400 border-slate-600';
  const statusBadge = (s: string) =>
    s === 'active' ? 'bg-green-500/20 text-green-400' :
    s === 'fulfilled' ? 'bg-blue-500/20 text-blue-400' :
    'bg-slate-600 text-slate-400';

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="border-b border-slate-800 bg-slate-900 px-8 py-6">
        <Link href="/wishes" className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wishes
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">{wish.customer_name}</h1>
            <p className="text-slate-400 mt-1">Created {formatDistanceToNow(new Date(wish.created_at), { addSuffix: true })}</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusBadge(wish.status)}`}>
            {wish.status.charAt(0).toUpperCase() + wish.status.slice(1)}
          </span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-8 py-8 space-y-8">
        {/* Wish Details */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-8">
          <h2 className="text-xl font-semibold text-white mb-6">Vehicle Preferences</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            <div><p className="text-xs text-slate-500 uppercase mb-1">Make</p><p className="text-white text-lg">{wish.make || <span className="text-slate-500">Any</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Model</p><p className="text-white text-lg">{wish.model || <span className="text-slate-500">Any</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Year Range</p><p className="text-white text-lg">{wish.year_min && wish.year_max ? `${wish.year_min} – ${wish.year_max}` : wish.year_min ? `${wish.year_min}+` : wish.year_max ? `Up to ${wish.year_max}` : <span className="text-slate-500">Any</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Max Budget</p><p className="text-white text-lg">{wish.budget_max ? `$${wish.budget_max.toLocaleString()}` : <span className="text-slate-500">No limit</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Max Mileage</p><p className="text-white text-lg">{wish.mileage_max ? `${wish.mileage_max.toLocaleString()} mi` : <span className="text-slate-500">No limit</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Color</p><p className="text-white text-lg">{wish.color_preference || <span className="text-slate-500">Any</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Body Type</p><p className="text-white text-lg">{wish.body_type || <span className="text-slate-500">Any</span>}</p></div>
            <div><p className="text-xs text-slate-500 uppercase mb-1">Source</p><p className="text-white text-lg">{wish.source === 'desk_log' ? 'Desk Log' : 'Manual'}</p></div>
          </div>

          {(wish.customer_phone || wish.customer_email) && (
            <div className="border-t border-slate-800 pt-6 mt-6">
              <p className="text-xs text-slate-500 uppercase mb-3">Contact</p>
              <div className="flex gap-8">
                {wish.customer_phone && <p className="text-slate-300"><span className="text-slate-500">Phone:</span> {wish.customer_phone}</p>}
                {wish.customer_email && <p className="text-slate-300"><span className="text-slate-500">Email:</span> {wish.customer_email}</p>}
              </div>
            </div>
          )}

          {wish.notes && (
            <div className="border-t border-slate-800 pt-6 mt-6">
              <p className="text-xs text-slate-500 uppercase mb-3">Notes</p>
              <p className="text-slate-300">{wish.notes}</p>
            </div>
          )}

          <div className="border-t border-slate-800 pt-6 mt-6 flex gap-3">
            {wish.status === 'active' && (
              <>
                <button onClick={() => handleStatusChange('fulfilled')} disabled={actionLoading} className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
                  <CheckCircle className="w-4 h-4" /> Mark Fulfilled
                </button>
                <button onClick={handleArchive} disabled={actionLoading} className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
                  <Archive className="w-4 h-4" /> Archive
                </button>
              </>
            )}
            {wish.status !== 'active' && (
              <button onClick={() => handleStatusChange('active')} disabled={actionLoading} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
                <RotateCcw className="w-4 h-4" /> Reactivate
              </button>
            )}
          </div>
        </div>

        {/* Matches */}
        <div>
          <h2 className="text-xl font-semibold text-white mb-4">Matched Vehicles ({matches.length})</h2>
          {matches.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-12 text-center">
              <p className="text-slate-400">No matches found yet. Matches will appear when matching inventory arrives.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {matches.map((match) => (
                <div key={match.id} className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-slate-700 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white">
                        {match.vehicles.year} {match.vehicles.make} {match.vehicles.model}
                        {match.vehicles.trim && <span className="text-slate-400 font-normal"> {match.vehicles.trim}</span>}
                      </h3>
                      <div className="mt-3 flex gap-6 text-sm">
                        <span className="text-slate-300">${match.vehicles.price?.toLocaleString()}</span>
                        <span className="text-slate-400">{match.vehicles.mileage?.toLocaleString()} mi</span>
                        {match.vehicles.color && <span className="text-slate-400">{match.vehicles.color}</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-3xl font-bold ${scoreColor(match.match_score)}`}>{Math.round(match.match_score)}%</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded border text-xs font-medium ${typeBadge(match.match_type)}`}>
                        {match.match_type.charAt(0).toUpperCase() + match.match_type.slice(1)}
                      </span>
                      <div className="mt-3 w-32">
                        <div className="w-full bg-slate-700 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${scoreBg(match.match_score)}`} style={{ width: `${match.match_score}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
