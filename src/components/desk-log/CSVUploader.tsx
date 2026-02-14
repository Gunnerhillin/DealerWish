'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface CSVUploaderProps {
  onComplete: (data: any) => void;
}

export function CSVUploader({ onComplete }: CSVUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        handleFile(file);
      } else {
        alert('Please upload a CSV file');
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = async (file: File) => {
    try {
      setIsUploading(true);
      setProgress(0);

      const formData = new FormData();
      formData.append('file', file);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + Math.random() * 30, 90));
      }, 200);

      const response = await fetch('/api/upload-desk-log', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setProgress(100);

      if (response.ok) {
        const data = await response.json();
        setTimeout(() => {
          onComplete(data);
          setIsUploading(false);
          setProgress(0);
        }, 500);
      } else {
        alert('Failed to upload file. Please try again.');
        setIsUploading(false);
        setProgress(0);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Error uploading file. Please try again.');
      setIsUploading(false);
      setProgress(0);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all ${
        isDragging
          ? 'border-blue-500 bg-blue-500/5'
          : 'border-slate-600 bg-slate-800/50 hover:bg-slate-800 hover:border-slate-500'
      } ${isUploading ? 'pointer-events-none opacity-75' : ''}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!isUploading ? (
        <>
          <div className="flex justify-center mb-3">
            <Upload className={`w-8 h-8 ${isDragging ? 'text-blue-400' : 'text-slate-400'}`} />
          </div>
          <h3 className="text-white font-semibold mb-1">Drop your CSV file here</h3>
          <p className="text-slate-400 text-sm">or click to browse your computer</p>
          <p className="text-slate-500 text-xs mt-3">CSV files only • Max 10MB</p>
        </>
      ) : (
        <>
          <div className="mb-4">
            <p className="text-white font-semibold mb-2">Uploading...</p>
            <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-500 h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-slate-400 text-sm mt-2">{Math.round(progress)}%</p>
          </div>
        </>
      )}
    </div>
  );
}
