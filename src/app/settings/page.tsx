"use client";

import React, { useState, useEffect } from "react";
import { useData } from "../../context/DataContext";
import { Settings, Save, AlertCircle } from "lucide-react";
import { EngineSettings } from "../../types/engine";

export default function SettingsPage() {
  const { settings, updateSettings, timesheets, isDataLoaded } = useData();
  
  const [localSettings, setLocalSettings] = useState<EngineSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Get unique categories from timesheets to display as options
  const uniqueCategories = React.useMemo(() => {
    if (!timesheets) return [];
    return Array.from(new Set(timesheets.map(t => t.category))).sort();
  }, [timesheets]);

  // Keep local state in sync if global state changes
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  if (!isDataLoaded) {
    return (
      <div className="text-slate-400">
        Please upload data on the dashboard first to configure settings.
      </div>
    );
  }

  const handleToggleCategory = (category: string) => {
    setLocalSettings(prev => {
      const isCurrentlyBillable = prev.billableCategories.includes(category);
      let newCategories;
      
      if (isCurrentlyBillable) {
        newCategories = prev.billableCategories.filter(c => c !== category);
      } else {
        newCategories = [...prev.billableCategories, category];
      }
      
      return { ...prev, billableCategories: newCategories };
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    
    // Simulate slight delay for UX
    await new Promise(r => setTimeout(r, 600));
    
    await updateSettings(localSettings);
    
    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8">
        <div>
          <h2 className="text-3xl font-display font-bold text-white tracking-tight flex items-center gap-3">
            <Settings className="w-8 h-8 text-indigo-400" />
            Engine Assumptions
          </h2>
          <p className="text-slate-400 mt-2 text-lg">Configure the core financial parameters used to calculate dashboard metrics.</p>
        </div>
      </div>

      <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden shadow-sm p-8 space-y-10">
        
        {/* Overhead Configuration */}
        <section>
          <h3 className="text-xl font-bold text-slate-200 mb-4 border-b border-white/5 pb-2">Global Monthly Overhead</h3>
          <p className="text-sm text-slate-400 mb-4">
            This is the total fixed cost (rent, software, utilities, unallocated expenses) that gets distributed across all billable hours to calculate the Indirect Cost Rate.
          </p>
          <div className="relative max-w-sm">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <span className="text-slate-400 font-medium">AED</span>
            </div>
            <input
              type="number"
              value={localSettings.overheadPerMonth}
              onChange={(e) => setLocalSettings({ ...localSettings, overheadPerMonth: Number(e.target.value) })}
              className="bg-slate-950 border border-slate-800 text-white text-lg rounded-xl focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-16 p-3"
            />
          </div>
        </section>

        {/* Billable Categories Configuration */}
        <section>
          <h3 className="text-xl font-bold text-slate-200 mb-4 border-b border-white/5 pb-2">Billable Categories</h3>
          <p className="text-sm text-slate-400 mb-6">
            Select which timesheet categories should be treated as "Billable". Hours logged under these categories will generate revenue. All unselected categories will be treated as non-billable, and their associated direct costs will be pushed into the indirect cost pool.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {uniqueCategories.map(category => {
              const isBillable = localSettings.billableCategories.includes(category);
              return (
                <label 
                  key={category} 
                  className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer border transition-colors ${
                    isBillable 
                      ? 'bg-indigo-500/10 border-indigo-500/30' 
                      : 'bg-slate-950 border-white/5 hover:bg-slate-900'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isBillable}
                    onChange={() => handleToggleCategory(category)}
                    className="w-5 h-5 rounded border-slate-700 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-900 bg-slate-900"
                  />
                  <span className={`font-medium ${isBillable ? 'text-indigo-300' : 'text-slate-300'}`}>
                    {category}
                  </span>
                </label>
              );
            })}
          </div>
          
          {uniqueCategories.length === 0 && (
            <div className="flex items-center gap-2 text-amber-400 bg-amber-500/10 p-4 rounded-lg border border-amber-500/20">
              <AlertCircle className="w-5 h-5" />
              <span>Upload timesheets to see available categories.</span>
            </div>
          )}
        </section>

        <div className="pt-6 border-t border-white/5 flex items-center justify-between">
          <div className="text-emerald-400 font-medium">
            {saveSuccess && "Settings saved successfully! Dashboard recalculated."}
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium py-3 px-8 rounded-xl transition-colors shadow-lg shadow-indigo-500/20"
          >
            <Save className="w-5 h-5" />
            {isSaving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
