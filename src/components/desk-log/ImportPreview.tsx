'use client';

import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';

interface PreferenceTag {
  type: string;
  value: string;
}

interface Record {
  full_name: string;
  vehicle_viewed: string;
  lead_status: string;
  end_visit_note: string;
  extracted_preferences: PreferenceTag[];
}

interface ImportData {
  total_records: number;
  active_leads: number;
  records_with_preferences: number;
  records: Record[];
}

interface ImportPreviewProps {
  importData: ImportData;
  onCreateWishes: (selectedIndices: number[]) => void;
  onBack: () => void;
  isLoading: boolean;
}

export function ImportPreview({
  importData,
  onCreateWishes,
  onBack,
  isLoading,
}: ImportPreviewProps) {
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [expandedNotes, setExpandedNotes] = useState<Set<number>>(new Set());

  const toggleRow = (index: number) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedRows(newSelected);
  };

  const toggleAllRows = () => {
    if (selectedRows.size === importData.records.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(importData.records.map((_, i) => i)));
    }
  };

  const toggleNoteExpanded = (index: number) => {
    const newExpanded = new Set(expandedNotes);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedNotes(newExpanded);
  };

  const getPreferenceColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'make':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'model':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'color':
        return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
      case 'price':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'trim':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  return (
    <div>
      {/* Back Button and Summary */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-slate-300 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          Back
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
          <p className="text-slate-400 text-sm">Total Records</p>
          <p className="text-2xl font-bold text-white mt-1">{importData.total_records}</p>
        </div>
        <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
          <p className="text-slate-400 text-sm">Active Leads</p>
          <p className="text-2xl font-bold text-white mt-1">{importData.active_leads}</p>
        </div>
        <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
          <p className="text-slate-400 text-sm">With Preferences</p>
          <p className="text-2xl font-bold text-white mt-1">{importData.records_with_preferences}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            {/* Table Header */}
            <thead className="bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedRows.size === importData.records.length && importData.records.length > 0}
                    onChange={toggleAllRows}
                    className="w-4 h-4 rounded border-slate-600 text-blue-600 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Customer</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Vehicle Viewed</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Status</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Notes</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Preferences</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-700">
              {importData.records.map((record, index) => (
                <tr
                  key={index}
                  className={`hover:bg-slate-800/50 transition-colors ${
                    selectedRows.has(index) ? 'bg-slate-800' : ''
                  }`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(index)}
                      onChange={() => toggleRow(index)}
                      className="w-4 h-4 rounded border-slate-600 text-blue-600 cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-3 text-sm text-white font-medium">{record.full_name}</td>
                  <td className="px-4 py-3 text-sm text-slate-400">{record.vehicle_viewed || '-'}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${
                      record.lead_status === 'active' ? 'bg-green-500/20 text-green-400' :
                      record.lead_status === 'prospect' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-slate-600 text-slate-300'
                    }`}>
                      {record.lead_status.charAt(0).toUpperCase() + record.lead_status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {record.end_visit_note ? (
                      <div className="max-w-xs">
                        {expandedNotes.has(index) ? (
                          <p className="text-slate-400 text-xs">{record.end_visit_note}</p>
                        ) : (
                          <p className="text-slate-400 text-xs truncate">{record.end_visit_note}</p>
                        )}
                        {record.end_visit_note.length > 50 && (
                          <button
                            onClick={() => toggleNoteExpanded(index)}
                            className="text-blue-400 hover:text-blue-300 text-xs mt-1 font-semibold"
                          >
                            {expandedNotes.has(index) ? 'Show less' : 'Show more'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-500 text-xs">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {record.extracted_preferences && record.extracted_preferences.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {record.extracted_preferences.map((pref, prefIndex) => (
                          <span
                            key={prefIndex}
                            className={`inline-block px-2 py-1 rounded text-xs font-medium border ${getPreferenceColor(pref.type)}`}
                          >
                            {pref.type}: {pref.value}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-500 text-xs">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => onCreateWishes(Array.from(selectedRows))}
          disabled={selectedRows.size === 0 || isLoading}
          className={`px-4 py-2 rounded font-semibold flex items-center gap-2 transition-colors ${
            selectedRows.size === 0 || isLoading
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50'
              : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
          }`}
        >
          {isLoading ? 'Creating...' : `Create Wishes (${selectedRows.size})`}
        </button>
        <button
          onClick={() => onCreateWishes(importData.records.map((_, i) => i))}
          disabled={isLoading}
          className={`px-4 py-2 rounded font-semibold transition-colors ${
            isLoading
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50'
              : 'bg-slate-700 hover:bg-slate-600 text-white cursor-pointer'
          }`}
        >
          {isLoading ? 'Creating...' : 'Create All Wishes'}
        </button>
      </div>
    </div>
  );
}
