'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Car, GitCompare, Bell, Plus, Upload, FileUp } from 'lucide-react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useAuth } from '@/hooks/useAuth';

interface Stats {
  activeWishes: number;
  totalVehicles: number;
  matchesFound: number;
  unreadNotifications: number;
}

interface Match {
  id: string;
  vehicle: {
    year: number;
    make: string;
    model: string;
    price: number;
    mileage: number;
  };
  wish: {
    customer_name: string;
  };
  score: number;
  created_at: string;
}

interface Wish {
  id: string;
  customer_name: string;
  criteria_summary: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const router = useRouter();
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const [statsRes, matchesRes, wishesRes] = await Promise.all([
          fetch('/api/stats'),
          fetch('/api/matches?limit=5'),
          fetch('/api/wishes?limit=5&sort=date')
        ]);

        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        }

        if (matchesRes.ok) {
          const matchesData = await matchesRes.json();
          setMatches(matchesData.matches);
        }

        if (wishesRes.ok) {
          const wishesData = await wishesRes.json();
          setWishes(wishesData.wishes);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-8 py-6">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1">Welcome back, {profile?.full_name || 'User'}</p>
      </div>

      <div className="p-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Active Wishes */}
          <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 hover:border-blue-500 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Active Wishes</p>
                <p className="text-3xl font-bold text-white mt-2">{stats?.activeWishes ?? 0}</p>
              </div>
              <div className="bg-blue-500/20 p-3 rounded-lg">
                <Heart className="w-6 h-6 text-blue-400" fill="currentColor" />
              </div>
            </div>
          </div>

          {/* Total Vehicles */}
          <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 hover:border-green-500 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Total Vehicles</p>
                <p className="text-3xl font-bold text-white mt-2">{stats?.totalVehicles ?? 0}</p>
              </div>
              <div className="bg-green-500/20 p-3 rounded-lg">
                <Car className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </div>

          {/* Matches Found */}
          <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 hover:border-amber-500 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Matches Found</p>
                <p className="text-3xl font-bold text-white mt-2">{stats?.matchesFound ?? 0}</p>
              </div>
              <div className="bg-amber-500/20 p-3 rounded-lg">
                <GitCompare className="w-6 h-6 text-amber-400" />
              </div>
            </div>
          </div>

          {/* Unread Notifications */}
          <div className="bg-slate-900 rounded-lg p-6 border border-slate-800 hover:border-red-500 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Unread Notifications</p>
                <p className="text-3xl font-bold text-white mt-2">{stats?.unreadNotifications ?? 0}</p>
              </div>
              <div className="bg-red-500/20 p-3 rounded-lg">
                <Bell className="w-6 h-6 text-red-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => router.push('/wishes/new')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Wish
          </button>
          <button
            onClick={() => router.push('/inventory')}
            className="bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Upload className="w-5 h-5" />
            Upload Inventory
          </button>
          <button
            onClick={() => router.push('/desk-log')}
            className="bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
          >
            <FileUp className="w-5 h-5" />
            Import Desk Log
          </button>
        </div>

        {/* Recent Matches */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Recent Matches</h2>
          {matches.length === 0 ? (
            <p className="text-slate-400">No matches yet</p>
          ) : (
            <div className="space-y-3">
              {matches.map((match) => (
                <div key={match.id} className="bg-slate-800 rounded p-4 border border-slate-700 hover:border-slate-600 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-white font-semibold">
                        {match.vehicle.year} {match.vehicle.make} {match.vehicle.model}
                      </p>
                      <p className="text-slate-400 text-sm mt-1">
                        Customer: {match.wish.customer_name} • Match Score: {Math.round(match.score)}%
                      </p>
                      <p className="text-slate-500 text-xs mt-1">
                        ${match.vehicle.price.toLocaleString()} • {match.vehicle.mileage.toLocaleString()} miles
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-amber-400 font-semibold">{Math.round(match.score)}%</div>
                      <p className="text-slate-500 text-xs">{new Date(match.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Wishes */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Recent Wishes</h2>
          {wishes.length === 0 ? (
            <p className="text-slate-400">No wishes yet</p>
          ) : (
            <div className="space-y-3">
              {wishes.map((wish) => (
                <div key={wish.id} className="bg-slate-800 rounded p-4 border border-slate-700 hover:border-slate-600 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-white font-semibold">{wish.customer_name}</p>
                      <p className="text-slate-400 text-sm mt-1">{wish.criteria_summary}</p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                        wish.status === 'active' ? 'bg-green-500/20 text-green-400' :
                        wish.status === 'fulfilled' ? 'bg-blue-500/20 text-blue-400' :
                        'bg-slate-600 text-slate-300'
                      }`}>
                        {wish.status.charAt(0).toUpperCase() + wish.status.slice(1)}
                      </span>
                      <p className="text-slate-500 text-xs mt-2">{new Date(wish.created_at).toLocaleDateString()}</p>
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
