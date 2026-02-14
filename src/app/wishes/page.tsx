'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { WishCard } from '@/components/wishes/WishCard';
import { Loader2, Plus, Heart } from 'lucide-react';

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
  match_count: number;
  best_match_type?: string;
}

export default function WishesPage() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<string>('active');
  const [activeCondition, setActiveCondition] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchWishes();
  }, [activeStatus, activeCondition, searchQuery]);

  const fetchWishes = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeStatus !== 'all') params.append('status', activeStatus);
      if (activeCondition !== 'all') params.append('condition', activeCondition);
      if (searchQuery.trim()) params.append('search', searchQuery);
      const res = await fetch(`/api/wishes?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch wishes');
      const data = await res.json();
      setWishes(data.wishes || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const statuses = ['all', 'active', 'fulfilled', 'archived'];

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="border-b border-slate-800 bg-slate-900 px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-blue-600">
              <Heart className="w-6 h-6 text-white" fill="white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Vehicle Wishes</h1>
              <p className="text-slate-400 text-sm mt-1">{wishes.length} wish{wishes.length !== 1 ? 'es' : ''}</p>
            </div>
          </div>
          <Link href="/wishes/new" className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
            <Plus className="w-4 h-4" /> New Wish
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="mb-8 space-y-4">
          <input
            placeholder="Search by customer name, make, or model..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 text-white placeholder:text-slate-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-2">
              {statuses.map((s) => (
                <button key={s} onClick={() => setActiveStatus(s)} className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${activeStatus === s ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'}`}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            <div className="h-6 w-px bg-slate-700" />
            <div className="flex gap-2">
              {[
                { value: 'all', label: 'All', color: 'bg-blue-600 text-white' },
                { value: 'new', label: 'New', color: 'bg-green-600 text-white' },
                { value: 'used', label: 'Used', color: 'bg-amber-600 text-white' },
              ].map((cond) => (
                <button
                  key={cond.value}
                  onClick={() => setActiveCondition(cond.value)}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                    activeCondition === cond.value
                      ? cond.color
                      : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                >
                  {cond.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-red-400 mb-4">{error}</p>
            <button onClick={fetchWishes} className="px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors">Try Again</button>
          </div>
        ) : wishes.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-16 h-16 text-slate-700 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No wishes yet</h3>
            <p className="text-slate-400 mb-6">Create your first wish to start matching with inventory.</p>
            <Link href="/wishes/new" className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
              <Plus className="w-4 h-4" /> Create Your First Wish
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishes.map((wish) => <WishCard key={wish.id} wish={wish} />)}
          </div>
        )}
      </div>
    </div>
  );
}
