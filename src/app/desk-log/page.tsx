'use client';

import { useState } from 'react';
import { CSVUploader } from '@/components/desk-log/CSVUploader';
import { ImportPreview } from '@/components/desk-log/ImportPreview';

interface ImportData {
  total_records: number;
  active_leads: number;
  records_with_preferences: number;
  records: Array<{
    full_name: string;
    vehicle_viewed: string;
    lead_status: string;
    end_visit_note: string;
    extracted_preferences: Array<{
      type: string;
      value: string;
    }>;
  }>;
}

export default function DeskLogPage() {
  const [importData, setImportData] = useState<ImportData | null>(null);
  const [previousImports, setPreviousImports] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleUploadComplete = (data: ImportData) => {
    setImportData(data);
    if (previousImports.length < 10) {
      setPreviousImports([data, ...previousImports]);
    }
  };

  const handleCreateWishes = async (selectedIndices: number[]) => {
    if (selectedIndices.length === 0) return;

    try {
      setLoading(true);
      const selectedRecords = selectedIndices.map((i) => importData!.records[i]);

      const response = await fetch('/api/desk-log/create-wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: selectedRecords }),
      });

      if (response.ok) {
        const result = await response.json();
        const matchMsg = result.matches_found > 0
          ? ` with ${result.matches_found} inventory match${result.matches_found !== 1 ? 'es' : ''} found!`
          : '!';
        alert(`Successfully created ${result.created_count} wishes${matchMsg}`);
        setImportData(null);
      } else {
        const err = await response.json().catch(() => null);
        alert(err?.error || 'Failed to create wishes. Please try again.');
      }
    } catch (error) {
      console.error('Failed to create wishes:', error);
      alert('Failed to create wishes. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-8 py-6">
        <h1 className="text-3xl font-bold text-white">Desk Log Import</h1>
        <p className="text-slate-400 mt-1">
          Import showroom desk logs to automatically create customer wishes based on viewed vehicles and preferences
        </p>
      </div>

      <div className="p-8">
        {!importData ? (
          <>
            {/* Upload Section */}
            <div className="bg-slate-900 rounded-lg border border-slate-800 p-8 mb-8">
              <h2 className="text-xl font-bold text-white mb-4">Import CSV File</h2>
              <p className="text-slate-400 text-sm mb-6">
                Upload a CSV file with desk log data. Expected columns: Customer Name, Vehicle Viewed, Lead Status, End Visit Note, Preferences
              </p>
              <CSVUploader onComplete={handleUploadComplete} />
            </div>

            {/* Previous Imports */}
            {previousImports.length > 0 && (
              <div className="bg-slate-900 rounded-lg border border-slate-800 p-6">
                <h2 className="text-xl font-bold text-white mb-4">Previous Imports</h2>
                <div className="space-y-3">
                  {previousImports.map((imp, index) => (
                    <div
                      key={index}
                      className="bg-slate-800 rounded p-4 border border-slate-700 hover:border-slate-600 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-white font-semibold">
                            {imp.total_records} records imported
                          </p>
                          <p className="text-slate-400 text-sm mt-1">
                            {imp.active_leads} active leads • {imp.records_with_preferences} with preferences
                          </p>
                        </div>
                        <button
                          onClick={() => setImportData(imp)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-semibold transition-colors"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <ImportPreview
            importData={importData}
            onCreateWishes={handleCreateWishes}
            onBack={() => setImportData(null)}
            isLoading={loading}
          />
        )}
      </div>
    </div>
  );
}
