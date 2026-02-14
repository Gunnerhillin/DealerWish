'use client';

import { useState, useRef } from 'react';
import { Upload, Car, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

export default function InventoryPage() {
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ added: number; updated: number; marked_sold: number; matches_found: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadResult(null);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload/vauto', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setUploadResult(data.stats || data);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-8 py-6">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Car className="w-8 h-8 text-green-400" />
          Inventory Management
        </h1>
        <p className="text-slate-400 mt-1">Upload Vauto inventory to sync vehicles and find matches</p>
      </div>

      <div className="p-8">
        <div className="max-w-2xl">
          <div className="bg-slate-900 rounded-lg border border-slate-800 p-8">
            <h2 className="text-xl font-bold text-white mb-2">Upload Vauto PDF</h2>
            <p className="text-slate-400 text-sm mb-6">
              Upload your Vauto PDF export to sync vehicle inventory. New vehicles will be added,
              existing ones updated, and matches automatically found for active wishes.
            </p>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 rounded-lg p-12 text-center cursor-pointer hover:border-blue-500 hover:bg-slate-800/50 transition"
            >
              <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <p className="text-white font-medium mb-1">Click to upload Vauto PDF</p>
              <p className="text-slate-500 text-sm">PDF files only</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {uploading && (
              <div className="mt-6 flex items-center gap-3 text-blue-400">
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Parsing and syncing inventory...</span>
              </div>
            )}

            {uploadError && (
              <div className="mt-6 bg-red-900/20 border border-red-800 rounded-lg p-4 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400">{uploadError}</p>
              </div>
            )}

            {uploadResult && (
              <div className="mt-6 bg-green-900/20 border border-green-800 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <h3 className="text-green-400 font-semibold">Sync Complete</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800 rounded p-3">
                    <p className="text-slate-400 text-xs">Added</p>
                    <p className="text-2xl font-bold text-green-400">{uploadResult.added}</p>
                  </div>
                  <div className="bg-slate-800 rounded p-3">
                    <p className="text-slate-400 text-xs">Updated</p>
                    <p className="text-2xl font-bold text-blue-400">{uploadResult.updated}</p>
                  </div>
                  <div className="bg-slate-800 rounded p-3">
                    <p className="text-slate-400 text-xs">Marked Sold</p>
                    <p className="text-2xl font-bold text-amber-400">{uploadResult.marked_sold}</p>
                  </div>
                  <div className="bg-slate-800 rounded p-3">
                    <p className="text-slate-400 text-xs">Matches Found</p>
                    <p className="text-2xl font-bold text-purple-400">{uploadResult.matches_found}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
