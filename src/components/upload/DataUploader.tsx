"use client";

import React, { useState } from "react";
import { parseProjectPrices, parseSalaries, parseTimesheet } from "../../ingestion/excelParser";
import { useData } from "../../context/DataContext";
import { UploadCloud, CheckCircle, Sparkles, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function DataUploader() {
  const { appendData, isDataLoaded } = useData();
  const router = useRouter();
  
  const [projectsFile, setProjectsFile] = useState<File | null>(null);
  const [salariesFile, setSalariesFile] = useState<File | null>(null);
  const [timesheetFile, setTimesheetFile] = useState<File | null>(null);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [error, setError] = useState("");

  const isAnyFileSelected = !!projectsFile || !!salariesFile || !!timesheetFile;
  const isUploadDisabled = isProcessing || isLoadingSample || (!isDataLoaded ? (!projectsFile || !salariesFile || !timesheetFile) : !isAnyFileSelected);

  const handleLoadSampleData = async () => {
    setIsLoadingSample(true);
    setError("");

    try {
      // Fetch sample files from public directory
      const [projRes, salRes, timeRes] = await Promise.all([
        fetch("/project-prices-2025.xlsx"),
        fetch("/salaries-2025.xlsx"),
        fetch("/timesheet-2025.xlsx")
      ]);

      if (!projRes.ok || !salRes.ok || !timeRes.ok) {
        throw new Error("Could not fetch sample files.");
      }

      const [projBlob, salBlob, timeBlob] = await Promise.all([
        projRes.blob(),
        salRes.blob(),
        timeRes.blob()
      ]);

      const projFile = new File([projBlob], "project-prices-2025.xlsx");
      const salFile = new File([salBlob], "salaries-2025.xlsx");
      const timeFile = new File([timeBlob], "timesheet-2025.xlsx");

      const [projectsData, salariesData, timesheetData] = await Promise.all([
        parseProjectPrices(projFile),
        parseSalaries(salFile),
        parseTimesheet(timeFile)
      ]);

      await appendData(projectsData, salariesData, timesheetData);
      router.push("/");
    } catch (err: any) {
      console.error(err);
      setError("Failed to load sample dataset automatically.");
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleProcess = async () => {
    if (!isDataLoaded && (!projectsFile || !salariesFile || !timesheetFile)) {
      setError("For the initial setup, please upload all three files to continue.");
      return;
    }
    
    if (isDataLoaded && !isAnyFileSelected) {
      setError("Please select at least one file to update the data.");
      return;
    }
    
    setIsProcessing(true);
    setError("");
    
    try {
      const [projectsData, salariesData, timesheetData] = await Promise.all([
        projectsFile ? parseProjectPrices(projectsFile) : Promise.resolve([]),
        salariesFile ? parseSalaries(salariesFile) : Promise.resolve([]),
        timesheetFile ? parseTimesheet(timesheetFile) : Promise.resolve([])
      ]);
      
      // Save and persist via safe append logic
      await appendData(projectsData, salariesData, timesheetData);
      
      // Redirect to the dashboard
      router.push("/");
      
    } catch (err: any) {
      setError("Failed to parse files. Please ensure they are valid .xlsx spreadsheets.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const FileRow = ({ 
    label, 
    file, 
    setFile 
  }: { 
    label: string, 
    file: File | null, 
    setFile: (f: File | null) => void 
  }) => (
    <div className="flex flex-col md:flex-row md:items-center justify-between p-4 border border-white/10 rounded-xl bg-slate-900/50 backdrop-blur-sm">
      <div className="flex items-center gap-3 mb-3 md:mb-0">
        <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
          <UploadCloud className="w-5 h-5" />
        </div>
        <span className="font-medium text-slate-200">{label}</span>
      </div>
      <div>
        {file ? (
          <div className="flex items-center gap-3 bg-slate-800/80 pl-3 pr-2 py-1.5 rounded-lg border border-white/5">
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium truncate max-w-50">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{file.name}</span>
            </div>
            <button 
              onClick={() => setFile(null)}
              className="text-xs bg-slate-900 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 px-2 py-1 rounded transition-colors"
            >
              Remove
            </button>
          </div>
        ) : (
          <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors inline-flex items-center">
            Browse File
            <input 
              type="file" 
              accept=".xlsx, .xls" 
              className="hidden" 
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) setFile(e.target.files[0]);
                // Reset the input value so the same file can be selected again if removed
                e.target.value = '';
              }}
            />
          </label>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto mt-12 bg-slate-950 p-8 rounded-xl border border-slate-800 shadow-xl">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Initialize Dashboard</h2>
        <p className="text-slate-400">Please upload the three required spreadsheets to calculate margins.</p>
      </div>
      
      <div className="space-y-4 mb-8">
        <FileRow label="Project Prices (.xlsx)" file={projectsFile} setFile={setProjectsFile} />
        <FileRow label="Salaries (.xlsx)" file={salariesFile} setFile={setSalariesFile} />
        <FileRow label="Timesheet (.xlsx)" file={timesheetFile} setFile={setTimesheetFile} />
      </div>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between border-t border-white/5 pt-6 gap-4">
        <button
          type="button"
          onClick={handleLoadSampleData}
          disabled={isLoadingSample || isProcessing}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-950/40 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/30 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {isLoadingSample ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
          ) : (
            <Sparkles className="w-4 h-4 text-indigo-400" />
          )}
          {isLoadingSample ? "Loading 2025 Dataset..." : "Load Sample 2025 Data (1-Click)"}
        </button>

        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
          {error && <span className="text-rose-400 text-xs">{error}</span>}
          <button
            onClick={handleProcess}
            disabled={isUploadDisabled}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium py-2.5 px-6 rounded-lg transition-colors shadow-lg shadow-indigo-500/20 text-sm whitespace-nowrap"
          >
            {isProcessing ? "Processing..." : (isDataLoaded ? "Update Data" : "Process & Calculate")}
          </button>
        </div>
      </div>
    </div>
  );
}
