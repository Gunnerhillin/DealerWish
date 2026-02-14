'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ArrowLeft } from 'lucide-react';

const COMMON_MAKES = ['GMC', 'Buick', 'Cadillac', 'Chevrolet', 'Ford', 'Dodge', 'Ram', 'Toyota', 'Honda', 'Nissan', 'Jeep', 'Kia', 'Hyundai', 'Subaru', 'BMW', 'Mercedes-Benz', 'Audi', 'Tesla', 'Lexus', 'Mazda'];
const BODY_TYPES = ['Any', 'Truck', 'SUV', 'Sedan', 'Coupe', 'Van', 'Wagon', 'Hatchback'];

export default function NewWishPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMakes, setShowMakes] = useState(false);
  const [formData, setFormData] = useState({
    customer_name: '', customer_phone: '', customer_email: '',
    make: '', model: '', year_min: '', year_max: '',
    mileage_max: '', budget_max: '', color_preference: '',
    body_type: 'Any', vehicle_condition: '', notes: '',
  });

  const filteredMakes = COMMON_MAKES.filter(m => m.toLowerCase().includes(formData.make.toLowerCase()));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'make') setShowMakes(value.length > 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_name.trim()) { setError('Customer name is required'); return; }
    setLoading(true);
    setError('');
    try {
      const payload: any = { customer_name: formData.customer_name };
      if (formData.customer_phone) payload.customer_phone = formData.customer_phone;
      if (formData.customer_email) payload.customer_email = formData.customer_email;
      if (formData.make) payload.make = formData.make;
      if (formData.model) payload.model = formData.model;
      if (formData.year_min) payload.year_min = parseInt(formData.year_min);
      if (formData.year_max) payload.year_max = parseInt(formData.year_max);
      if (formData.mileage_max) payload.mileage_max = parseInt(formData.mileage_max);
      if (formData.budget_max) payload.budget_max = parseInt(formData.budget_max);
      if (formData.color_preference) payload.color_preference = formData.color_preference;
      if (formData.body_type !== 'Any') payload.body_type = formData.body_type;
      if (formData.vehicle_condition) payload.vehicle_condition = formData.vehicle_condition;
      if (formData.notes) payload.notes = formData.notes;

      const res = await fetch('/api/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Failed to create wish'); }
      const wish = await res.json();
      router.push(`/wishes/${wish.id}`);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full bg-slate-700 border border-slate-600 text-white placeholder:text-slate-500 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="border-b border-slate-800 bg-slate-900 px-8 py-6">
        <Link href="/wishes" className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wishes
        </Link>
        <h1 className="text-3xl font-bold text-white">Create New Wish</h1>
      </div>

      <div className="max-w-4xl mx-auto px-8 py-8">
        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-6">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Customer Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Customer Name *</label>
                <input type="text" name="customer_name" value={formData.customer_name} onChange={handleChange} placeholder="John Smith" className={inputClass} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
                  <input type="tel" name="customer_phone" value={formData.customer_phone} onChange={handleChange} placeholder="(555) 123-4567" className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
                  <input type="email" name="customer_email" value={formData.customer_email} onChange={handleChange} placeholder="john@example.com" className={inputClass} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Vehicle Preferences</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Condition</label>
                <div className="flex gap-2">
                  {['', 'new', 'used'].map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, vehicle_condition: cond }))}
                      className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                        formData.vehicle_condition === cond
                          ? cond === 'new'
                            ? 'bg-green-600 text-white'
                            : cond === 'used'
                            ? 'bg-amber-600 text-white'
                            : 'bg-blue-600 text-white'
                          : 'bg-slate-700 text-slate-400 hover:text-white border border-slate-600'
                      }`}
                    >
                      {cond === '' ? 'No Preference' : cond === 'new' ? 'New' : 'Used'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Make</label>
                  <input type="text" name="make" value={formData.make} onChange={handleChange} onFocus={() => formData.make && setShowMakes(true)} onBlur={() => setTimeout(() => setShowMakes(false), 200)} placeholder="GMC, Ford, Toyota..." className={inputClass} />
                  {showMakes && filteredMakes.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-slate-700 border border-slate-600 rounded-lg shadow-lg z-10 max-h-48 overflow-auto">
                      {filteredMakes.map(make => (
                        <button key={make} type="button" onMouseDown={() => { setFormData(p => ({ ...p, make })); setShowMakes(false); }} className="w-full text-left px-4 py-2 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors">
                          {make}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Model</label>
                  <input type="text" name="model" value={formData.model} onChange={handleChange} placeholder="Sierra, F-150, Camry..." className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-300 mb-2">Year (From)</label><input type="number" name="year_min" value={formData.year_min} onChange={handleChange} placeholder="2020" className={inputClass} /></div>
                <div><label className="block text-sm font-medium text-slate-300 mb-2">Year (To)</label><input type="number" name="year_max" value={formData.year_max} onChange={handleChange} placeholder="2026" className={inputClass} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Max Budget</label>
                  <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span><input type="number" name="budget_max" value={formData.budget_max} onChange={handleChange} placeholder="50000" className={`${inputClass} pl-7`} /></div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Max Mileage</label>
                  <div className="relative"><input type="number" name="mileage_max" value={formData.mileage_max} onChange={handleChange} placeholder="100000" className={inputClass} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">mi</span></div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Body Type</label>
                  <select name="body_type" value={formData.body_type} onChange={handleChange} className={inputClass}>
                    {BODY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Color Preference</label>
                  <input type="text" name="color_preference" value={formData.color_preference} onChange={handleChange} placeholder="Black, Silver, Red..." className={inputClass} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Notes</h2>
            <textarea name="notes" value={formData.notes} onChange={handleChange} placeholder="Any special requirements or preferences..." rows={4} className={`${inputClass} resize-none`} />
          </div>

          <div className="flex gap-4 justify-end">
            <Link href="/wishes" className="px-6 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium transition-colors">Cancel</Link>
            <button type="submit" disabled={loading} className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 transition-colors">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Creating...' : 'Create Wish & Find Matches'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
