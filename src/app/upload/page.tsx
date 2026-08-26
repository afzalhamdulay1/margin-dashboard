"use client";

import React from "react";
import DataUploader from "../../components/upload/DataUploader";
import { useData } from "../../context/DataContext";
import { Trash2 } from "lucide-react";

export default function UploadPage() {
  const { clearData, isDataLoaded } = useData();

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-display font-bold text-white tracking-tight">Data Management</h2>
        <p className="text-slate-400 mt-2 text-lg">
          Upload new spreadsheets to overwrite or append data. The system automatically prevents duplicates when updating specific months.
        </p>
      </div>

      <DataUploader />

      {isDataLoaded && (
        <div className="bg-rose-950/20 border border-rose-900/50 rounded-xl p-6 mt-12 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-rose-400 mb-1">Danger Zone</h3>
            <p className="text-slate-400 text-sm">This will permanently delete all local IndexedDB data and reset the dashboard.</p>
          </div>
          <button 
            onClick={clearData}
            className="flex items-center gap-2 bg-rose-600/10 text-rose-500 hover:bg-rose-600 hover:text-white px-4 py-2 rounded-lg transition-colors font-medium text-sm"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Data
          </button>
        </div>
      )}
    </div>
  );
}
