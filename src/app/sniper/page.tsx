'use client';

import { useState, useEffect } from 'react';
import { Crosshair, User, Clock, Car, DollarSign, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

interface Lead {
  id: string;
  customerName: string;
  vehicleWanted: {
    make: string;
    model: string;
    yearMin: number;
    yearMax: number;
    budget: number;
    colorPreference?: string;
  };
  originalSalesperson: string;
  daysStale: number;
  matchCount?: number;
  notes?: string;
}

export default function SniperPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Check admin access on mount
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const response = await fetch('/api/admin/role');
        if (!response.ok) {
          setIsAdmin(false);
          return;
        }
        const data = await response.json();
        setIsAdmin(data.isAdmin === true);
      } catch (err) {
        setIsAdmin(false);
      }
    };

    checkAdmin();
  }, []);

  // Fetch stale leads when admin is confirmed
  useEffect(() => {
    if (isAdmin !== true) return;

    const fetchLeads = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('/api/admin/sniper');
        if (!response.ok) {
          throw new Error('Failed to fetch stale leads');
        }
        const data = await response.json();
        setLeads(data.leads || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchLeads();
  }, [isAdmin]);

  // Handle take lead action
  const handleTakeLead = async (lead: Lead) => {
    const confirmMessage = `Take this lead from ${lead.originalSalesperson}? The lead for ${lead.customerName} wanting a ${lead.vehicleWanted.make} ${lead.vehicleWanted.model} will be reassigned to you.`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setRemovingId(lead.id);

    try {
      const response = await fetch(`/api/admin/sniper/${lead.id}`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to take lead');
      }

      // Remove lead from list
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setToast(`Successfully took lead for ${lead.customerName}`);

      // Auto-dismiss toast after 4 seconds
      setTimeout(() => setToast(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to take lead');
      setToast(null);
    } finally {
      setRemovingId(null);
    }
  };

  // Get color for days stale
  const getDaysStaleColor = (days: number): string => {
    if (days >= 60) return 'text-red-400';
    if (days >= 45) return 'text-orange-400';
    return 'text-yellow-400';
  };

  // Get background color for days badge
  const getDaysStaleBackground = (days: number): string => {
    if (days >= 60) return 'bg-red-950';
    if (days >= 45) return 'bg-orange-950';
    return 'bg-yellow-950';
  };

  // Access denied view
  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="mb-6 flex justify-center">
            <AlertTriangle className="w-16 h-16 text-red-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-slate-400 mb-8">
            You do not have permission to access this page. Admin access required.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <div className="h-12 bg-slate-800 rounded w-1/3 mb-4 animate-pulse"></div>
            <div className="h-6 bg-slate-800 rounded w-1/2 animate-pulse"></div>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="h-24 bg-slate-800 rounded animate-pulse"></div>
            <div className="h-24 bg-slate-800 rounded animate-pulse"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-48 bg-slate-800 rounded-lg animate-pulse"
              ></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <div className="flex items-center gap-4 mb-4">
            <Crosshair className="w-10 h-10 text-blue-400" />
            <h1 className="text-4xl font-bold text-white">Lead Sniper</h1>
          </div>
          <p className="text-slate-400 text-lg">
            Leads inactive for 30+ days available for reassignment
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-8 p-4 bg-red-950 border border-red-700 rounded-lg">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {/* Toast Message */}
        {toast && (
          <div className="mb-8 p-4 bg-green-950 border border-green-700 rounded-lg">
            <p className="text-green-200">{toast}</p>
          </div>
        )}

        {/* Stats Bar */}
        {leads.length > 0 && (
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-2">
                <Clock className="w-5 h-5 text-slate-400" />
                <p className="text-slate-400 font-medium">Total Stale Leads</p>
              </div>
              <p className="text-3xl font-bold text-white">{leads.length}</p>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-2">
                <AlertTriangle className="w-5 h-5 text-slate-400" />
                <p className="text-slate-400 font-medium">Oldest Lead Age</p>
              </div>
              <p className="text-3xl font-bold text-red-400">
                {Math.max(...leads.map((l) => l.daysStale))} days
              </p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {leads.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Crosshair className="w-16 h-16 text-slate-600 mb-6" />
            <h2 className="text-2xl font-bold text-white mb-2">
              No Stale Leads
            </h2>
            <p className="text-slate-400">All leads are being actively worked</p>
          </div>
        )}

        {/* Lead Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="bg-slate-800 border border-slate-700 rounded-lg p-6 hover:border-slate-600 transition"
            >
              {/* Customer Name */}
              <h3 className="text-xl font-bold text-white mb-4">
                {lead.customerName}
              </h3>

              {/* Vehicle Wanted */}
              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-2">
                  <Car className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                  <div>
                    <p className="text-slate-300">
                      {lead.vehicleWanted.make} {lead.vehicleWanted.model}
                    </p>
                    <p className="text-slate-500 text-sm">
                      {lead.vehicleWanted.yearMin}-{lead.vehicleWanted.yearMax}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <DollarSign className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                  <p className="text-slate-300">
                    ${lead.vehicleWanted.budget.toLocaleString()}
                  </p>
                </div>

                {lead.vehicleWanted.colorPreference && (
                  <div className="flex items-start gap-2">
                    <div className="w-4 h-4 rounded-full border border-slate-400 mt-1 flex-shrink-0"></div>
                    <p className="text-slate-300">
                      {lead.vehicleWanted.colorPreference}
                    </p>
                  </div>
                )}
              </div>

              {/* Original Salesperson */}
              <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-700">
                <User className="w-4 h-4 text-slate-400" />
                <p className="text-slate-400 text-sm">
                  From: <span className="text-slate-300">{lead.originalSalesperson}</span>
                </p>
              </div>

              {/* Days Stale and Match Count */}
              <div className="flex items-center gap-2 mb-6">
                <span
                  className={`px-3 py-1 rounded text-sm font-medium ${getDaysStaleBackground(lead.daysStale)} ${getDaysStaleColor(lead.daysStale)}`}
                >
                  {lead.daysStale} days stale
                </span>
                {lead.matchCount && lead.matchCount > 0 && (
                  <span className="px-3 py-1 rounded text-sm font-medium bg-blue-950 text-blue-300">
                    {lead.matchCount} match{lead.matchCount > 1 ? 'es' : ''}
                  </span>
                )}
              </div>

              {/* Notes Preview */}
              {lead.notes && (
                <div className="mb-6 p-3 bg-slate-700 rounded border border-slate-600">
                  <p className="text-slate-300 text-sm line-clamp-2">
                    {lead.notes}
                  </p>
                </div>
              )}

              {/* Take Lead Button */}
              <button
                onClick={() => handleTakeLead(lead)}
                disabled={removingId === lead.id}
                className="w-full py-3 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 disabled:from-slate-600 disabled:to-slate-600 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
              >
                <Crosshair className="w-5 h-5" />
                {removingId === lead.id ? 'Taking...' : 'Take Lead'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
