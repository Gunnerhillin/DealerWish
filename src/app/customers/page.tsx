'use client';

import { useEffect, useState } from 'react';
import { Users, Search, Trash2, Loader2, Phone, Mail, Heart } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface Customer {
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  wish_count: number;
  active_wishes: number;
  latest_wish: string;
  wish_ids: string[];
}

export default function CustomersPage() {
  const { supabase, user, loading: authLoading } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // Only fetch once auth is loaded and user exists
    if (!authLoading && user) {
      fetchCustomers();
    } else if (!authLoading && !user) {
      setLoading(false);
    }
  }, [authLoading, user]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);

      // Fetch all wishes - RLS will scope to current user (or all for admin)
      const { data: wishes, error } = await supabase
        .from('wishes')
        .select('id, customer_name, customer_phone, customer_email, status, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Wishes query error:', error);
        setCustomers([]);
        setLoading(false);
        return;
      }
      if (!wishes || wishes.length === 0) {
        setCustomers([]);
        setLoading(false);
        return;
      }

      // Group by customer_name
      const grouped = new Map<string, Customer>();
      for (const w of wishes) {
        const name = w.customer_name || 'Unknown';
        const existing = grouped.get(name);
        if (existing) {
          existing.wish_count++;
          if (w.status === 'active') existing.active_wishes++;
          existing.wish_ids.push(w.id);
          if (!existing.customer_phone && w.customer_phone) existing.customer_phone = w.customer_phone;
          if (!existing.customer_email && w.customer_email) existing.customer_email = w.customer_email;
        } else {
          grouped.set(name, {
            customer_name: name,
            customer_phone: w.customer_phone,
            customer_email: w.customer_email,
            wish_count: 1,
            active_wishes: w.status === 'active' ? 1 : 0,
            latest_wish: w.created_at,
            wish_ids: [w.id],
          });
        }
      }

      setCustomers(Array.from(grouped.values()));
    } catch (err) {
      console.error('Failed to fetch customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (customer: Customer) => {
    try {
      setDeleting(true);

      // Delete all wishes for this customer
      // wish_matches auto-delete via ON DELETE CASCADE
      for (const wishId of customer.wish_ids) {
        const { error } = await supabase
          .from('wishes')
          .delete()
          .eq('id', wishId);

        if (error) {
          console.error('Failed to delete wish:', wishId, error);
        }
      }

      // Remove from local state
      setCustomers(prev => prev.filter(c => c.customer_name !== customer.customer_name));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete customer:', err);
      alert('Failed to delete customer. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = customers.filter(c =>
    c.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.customer_phone && c.customer_phone.includes(searchQuery)) ||
    (c.customer_email && c.customer_email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900 px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-lg bg-blue-600">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Customers</h1>
            <p className="text-slate-400 text-sm mt-1">
              {customers.length} customer{customers.length !== 1 ? 's' : ''} saved
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8">
        {/* Search */}
        <div className="mb-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            placeholder="Search by name, phone, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 text-white placeholder:text-slate-500 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-16 h-16 text-slate-700 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {searchQuery ? 'No customers found' : 'No customers yet'}
            </h3>
            <p className="text-slate-400">
              {searchQuery
                ? 'Try a different search term.'
                : 'Customers will appear here when you create wishes.'}
            </p>
          </div>
        ) : (
          <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-800 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Customer</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Contact</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-slate-300">Wishes</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Last Activity</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filtered.map((customer) => (
                  <tr key={customer.customer_name} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-white font-medium">{customer.customer_name}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {customer.customer_phone && (
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Phone className="w-3.5 h-3.5" />
                            {customer.customer_phone}
                          </div>
                        )}
                        {customer.customer_email && (
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Mail className="w-3.5 h-3.5" />
                            {customer.customer_email}
                          </div>
                        )}
                        {!customer.customer_phone && !customer.customer_email && (
                          <span className="text-slate-500 text-sm">No contact info</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Heart className="w-4 h-4 text-blue-400" />
                        <span className="text-white font-medium">{customer.wish_count}</span>
                        {customer.active_wishes > 0 && (
                          <span className="text-xs bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full ml-1">
                            {customer.active_wishes} active
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {new Date(customer.latest_wish).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {deleteConfirm === customer.customer_name ? (
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-red-400 text-xs mr-1">Delete all wishes?</span>
                          <button
                            onClick={() => handleDelete(customer)}
                            disabled={deleting}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs rounded-lg font-medium transition disabled:opacity-50"
                          >
                            {deleting ? 'Deleting...' : 'Yes'}
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs rounded-lg font-medium transition"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(customer.customer_name)}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                          title="Delete customer and all wishes"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
