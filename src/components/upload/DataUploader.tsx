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
  
  const [fileErrors, setFileErrors] = useState<{
    projects?: string;
    salaries?: string;
    timesheet?: string;
    general?: string;
  }>({});

  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);

  const isAnyFileSelected = !!projectsFile || !!salariesFile || !!timesheetFile;
  const isUploadDisabled = isProcessing || isLoadingSample || (!isDataLoaded ? (!projectsFile || !salariesFile || !timesheetFile) : !isAnyFileSelected);

  const handleLoadSampleData = async () => {
    setIsLoadingSample(true);
    setFileErrors({});

    try {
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
      setFileErrors({ general: "Failed to load sample dataset automatically." });
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleProcess = async () => {
    const newErrors: { projects?: string; salaries?: string; timesheet?: string; general?: string } = {};

    if (!isDataLoaded) {
      if (!projectsFile) newErrors.projects = "Project Prices file is required.";
      if (!salariesFile) newErrors.salaries = "Salaries file is required.";
      if (!timesheetFile) newErrors.timesheet = "Timesheet file is required.";
      
      if (Object.keys(newErrors).length > 0) {
        setFileErrors(newErrors);
        return;
      }
    } else if (!isAnyFileSelected) {
      setFileErrors({ general: "Please select at least one file to update." });
      return;
    }
    
    setIsProcessing(true);
    setFileErrors({});

    let projectsData: any[] = [];
    let salariesData: any[] = [];
    let timesheetData: any[] = [];

    // Parse each file independently and collect all specific errors
    if (projectsFile) {
      try {
        projectsData = await parseProjectPrices(projectsFile);
      } catch (err: any) {
        newErrors.projects = err?.message || "Invalid Project Prices file.";
      }
    }

    if (salariesFile) {
      try {
        salariesData = await parseSalaries(salariesFile);
      } catch (err: any) {
        newErrors.salaries = err?.message || "Invalid Salaries file.";
      }
    }

    if (timesheetFile) {
      try {
        timesheetData = await parseTimesheet(timesheetFile);
      } catch (err: any) {
        newErrors.timesheet = err?.message || "Invalid Timesheet file.";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setFileErrors(newErrors);
      setIsProcessing(false);
      return;
    }
    
    try {
      await appendData(projectsData, salariesData, timesheetData);
      router.push("/");
    } catch (err: any) {
      setFileErrors({ general: err?.message || "An unexpected error occurred while saving data." });
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const FileRow = ({ 
    label, 
    file, 
    setFile,
    errorKey
  }: { 
    label: string, 
    file: File | null, 
    setFile: (f: File | null) => void,
    errorKey: "projects" | "salaries" | "timesheet"
  }) => {
    const errorMsg = fileErrors[errorKey];
    const hasError = !!errorMsg;

    return (
      <div className="space-y-1.5">
        <div className={`flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-xl bg-slate-900/50 backdrop-blur-sm transition-colors ${
          hasError 
            ? "border-rose-500/50 bg-rose-950/10" 
            : "border-white/10 hover:border-white/20"
        }`}>
          <div className="flex items-center gap-3 mb-3 md:mb-0">
            <div className={`p-2 rounded-lg ${hasError ? "bg-rose-500/10 text-rose-400" : "bg-indigo-500/10 text-indigo-400"}`}>
              <UploadCloud className="w-5 h-5" />
            </div>
            <span className="font-medium text-slate-200">{label}</span>
          </div>
          <div>
            {file ? (
              <div className="flex items-center gap-3 bg-slate-800/80 pl-3 pr-2 py-1.5 rounded-lg border border-white/5">
                <div className={`flex items-center gap-2 text-sm font-medium truncate max-w-50 ${hasError ? "text-rose-400" : "text-emerald-400"}`}>
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{file.name}</span>
                </div>
                <button 
                  onClick={() => {
                    setFile(null);
                    setFileErrors(prev => ({ ...prev, [errorKey]: undefined }));
                  }}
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
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                      setFileErrors(prev => ({ ...prev, [errorKey]: undefined }));
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
        </div>

        {/* Error message directly beneath this specific file slot */}
        {hasError && (
          <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in duration-200">
            <span className="text-rose-400 font-bold shrink-0">✕</span>
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-2xl mx-auto mt-12 bg-slate-950 p-8 rounded-xl border border-slate-800 shadow-xl">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Initialize Dashboard</h2>
        <p className="text-slate-400 text-sm">Please upload the three required spreadsheets to calculate margins.</p>
      </div>
      
      <div className="space-y-4 mb-8">
        <FileRow label="Project Prices (.xlsx)" file={projectsFile} setFile={setProjectsFile} errorKey="projects" />
        <FileRow label="Salaries (.xlsx)" file={salariesFile} setFile={setSalariesFile} errorKey="salaries" />
        <FileRow label="Timesheet (.xlsx)" file={timesheetFile} setFile={setTimesheetFile} errorKey="timesheet" />
      </div>
      
      {fileErrors.general && (
        <div className="mb-6 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <span className="text-rose-400 font-bold">✕</span>
          <span>{fileErrors.general}</span>
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between border-t border-white/10 pt-6 gap-4">
        <button
          type="button"
          onClick={handleLoadSampleData}
          disabled={isLoadingSample || isProcessing}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-950/40 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/30 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {isLoadingSample ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
          ) : (
            <Sparkles className="w-4 h-4 text-indigo-400" />
          )}
          {isLoadingSample ? "Loading 2025 Dataset..." : "Load Sample 2025 Data (1-Click)"}
        </button>

        <button
          onClick={handleProcess}
          disabled={isUploadDisabled}
          className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium py-2.5 px-6 rounded-lg transition-colors shadow-lg shadow-indigo-500/20 text-sm whitespace-nowrap"
        >
          {isProcessing ? "Processing..." : (isDataLoaded ? "Update Data" : "Process & Calculate")}
        </button>
      </div>
    </div>
  );
}
