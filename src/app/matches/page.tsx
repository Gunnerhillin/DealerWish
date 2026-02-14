'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Loader2 } from 'lucide-react';
import { MatchCard } from '@/components/matches/MatchCard';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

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

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [matchType, setMatchType] = useState('all');
  const [sort, setSort] = useState('score');
  const [page, setPage] = useState(1);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const pageSize = 12;

  const fetchMatches = async () => {
      try {
        setLoading(true);
        const offset = (page - 1) * pageSize;
        let url = `/api/matches?limit=${pageSize}&offset=${offset}&sort=${sort}`;

        if (matchType !== 'all') {
          url += `&match_type=${matchType}`;
        }

        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          setMatches(data.matches);
          setTotal(data.total);
        }
      } catch (error) {
        console.error('Failed to fetch matches:', error);
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    fetchMatches();
  }, [matchType, sort, page]);

  const handleDismiss = async (matchId: string) => {
    try {
      const response = await fetch(`/api/matches/${matchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'dismiss' }),
      });

      if (response.ok) {
        setMatches(matches.filter((m) => m.id !== matchId));
        setTotal(total - 1);
      }
    } catch (error) {
      console.error('Failed to dismiss match:', error);
    }
  };

  const handleFulfill = async (matchId: string) => {
    try {
      const response = await fetch(`/api/matches/${matchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'fulfill' }),
      });

      if (response.ok) {
        setMatches(matches.filter((m) => m.id !== matchId));
        setTotal(total - 1);
      }
    } catch (error) {
      console.error('Failed to fulfill wish:', error);
    }
  };

  const handleFindMatches = async () => {
    try {
      setScanning(true);
      setScanResult(null);
      const response = await fetch('/api/matches/run', { method: 'POST' });
      if (response.ok) {
        const data = await response.json();
        setScanResult(data.message);
        // Refresh the matches list
        await fetchMatches();
      } else {
        setScanResult('Failed to run matching. Please try again.');
      }
    } catch (error) {
      console.error('Failed to run matching:', error);
      setScanResult('Error running matching engine.');
    } finally {
      setScanning(false);
      setTimeout(() => setScanResult(null), 5000);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  if (loading && matches.length === 0) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Matches</h1>
            <p className="text-slate-400 mt-1">Find the perfect vehicle for your customers</p>
          </div>
          <button
            onClick={handleFindMatches}
            disabled={scanning}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg font-medium transition-colors"
          >
            {scanning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            {scanning ? 'Scanning...' : 'Find Matches'}
          </button>
        </div>
        {scanResult && (
          <div className="mt-3 px-4 py-2.5 bg-blue-600/10 border border-blue-500/20 rounded-lg text-blue-400 text-sm">
            {scanResult}
          </div>
        )}
      </div>

      <div className="p-8">
        {/* Filter and Sort Bar */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            {/* Match Type Tabs */}
            <div className="flex items-center gap-2 border-r border-slate-700 pr-4">
              <span className="text-slate-400 text-sm font-medium">Type:</span>
              <div className="flex gap-2">
                {['all', 'exact', 'close', 'partial'].map((type) => (
                  <button
                    key={type}
                    onClick={() => {
                      setMatchType(type);
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                      matchType === type
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm font-medium">Sort:</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800 text-white rounded px-3 py-1 text-sm border border-slate-700 hover:border-slate-600 transition-colors"
              >
                <option value="score">Highest Score</option>
                <option value="date">Newest First</option>
              </select>
            </div>

            {/* Total Count */}
            <div className="ml-auto text-slate-400 text-sm">
              {total > 0 ? `${total} match${total !== 1 ? 'es' : ''} found` : 'No matches'}
            </div>
          </div>
        </div>

        {/* Matches Grid */}
        {matches.length === 0 ? (
          <div className="bg-slate-900 rounded-lg border border-slate-800 p-12 text-center">
            <p className="text-slate-400 text-lg">No matches found</p>
            <p className="text-slate-500 text-sm mt-2">
              Try adjusting your filters or wait for new inventory
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
              {matches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onDismiss={handleDismiss}
                  onFulfill={handleFulfill}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="p-2 rounded border border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-10 h-10 rounded font-semibold transition-colors ${
                          page === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="p-2 rounded border border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
