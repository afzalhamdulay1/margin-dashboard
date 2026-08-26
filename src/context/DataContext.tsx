"use client";

import React, { createContext, useContext, useState, useMemo, useEffect, ReactNode } from "react";
import { Project, Salary, TimesheetEntry } from "../types/models";
import { EngineSettings, CalculationResult } from "../types/engine";
import { calculateFinancials } from "../engine/costEngine";
import { get, set } from "idb-keyval";
import DataUploader from "../components/upload/DataUploader";

interface DataContextType {
  projects: Project[];
  salaries: Salary[];
  timesheets: TimesheetEntry[];
  
  settings: EngineSettings;
  updateSettings: (s: EngineSettings) => Promise<void>;
  
  appendData: (p: Project[], s: Salary[], t: TimesheetEntry[]) => Promise<void>;
  clearData: () => Promise<void>;
  
  calculatedData: CalculationResult | null;
  isDataLoaded: boolean;
  isLoading: boolean; // For initial DB fetch
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [settings, setSettings] = useState<EngineSettings>({
    overheadPerMonth: 400000,
    billableCategories: ["Projects", "Enhancements", "Hosting"]
  });

  // 1. Load data from IndexedDB on mount
  useEffect(() => {
    async function loadFromDB() {
      try {
        const storedProjects = await get<Project[]>("margin-projects");
        const storedSalaries = await get<Salary[]>("margin-salaries");
        const storedTimesheets = await get<TimesheetEntry[]>("margin-timesheets");
        const storedSettings = await get<EngineSettings>("margin-settings");
        
        if (storedProjects) setProjects(storedProjects);
        if (storedSalaries) setSalaries(storedSalaries);
        if (storedTimesheets) setTimesheets(storedTimesheets);
        if (storedSettings) setSettings(storedSettings);
      } catch (err) {
        console.error("Failed to load from IndexedDB", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadFromDB();
  }, []);

  const updateSettings = async (newSettings: EngineSettings) => {
    setSettings(newSettings);
    await set("margin-settings", newSettings);
  };

  // 2. Safe Append Logic (Persists and updates state)
  const appendData = async (
    newProjects: Project[], 
    newSalaries: Salary[], 
    newTimesheets: TimesheetEntry[]
  ) => {
    let updatedProjects = [...projects];
    let updatedSalaries = [...salaries];
    let updatedTimesheets = [...timesheets];

    if (newProjects.length > 0) {
      const existingMap = new Map(projects.map(p => [p.refCode, p]));
      for (const p of newProjects) existingMap.set(p.refCode, p);
      updatedProjects = Array.from(existingMap.values());
    }

    if (newSalaries.length > 0) {
      const existingMap = new Map(salaries.map(s => [s.employeeNo, s]));
      for (const s of newSalaries) existingMap.set(s.employeeNo, s);
      updatedSalaries = Array.from(existingMap.values());
    }

    if (newTimesheets.length > 0) {
      const monthsBeingUploaded = new Set(newTimesheets.map(t => t.month));
      const retainedTimesheets = timesheets.filter(t => !monthsBeingUploaded.has(t.month));
      updatedTimesheets = [...retainedTimesheets, ...newTimesheets];
    }

    setProjects(updatedProjects);
    setSalaries(updatedSalaries);
    setTimesheets(updatedTimesheets);

    await Promise.all([
      set("margin-projects", updatedProjects),
      set("margin-salaries", updatedSalaries),
      set("margin-timesheets", updatedTimesheets)
    ]);
  };

  const clearData = async () => {
    setProjects([]);
    setSalaries([]);
    setTimesheets([]);
    await set("margin-projects", []);
    await set("margin-salaries", []);
    await set("margin-timesheets", []);
  };

  const isDataLoaded = projects.length > 0 && salaries.length > 0 && timesheets.length > 0;

  const calculatedData = useMemo(() => {
    if (!isDataLoaded) return null;
    return calculateFinancials(projects, salaries, timesheets, settings);
  }, [projects, salaries, timesheets, settings, isDataLoaded]);

  return (
    <DataContext.Provider value={{
      projects,
      salaries,
      timesheets,
      settings,
      updateSettings,
      appendData,
      clearData,
      calculatedData,
      isDataLoaded,
      isLoading
    }}>
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-slate-400 animate-pulse font-medium">Loading Dashboard Data...</div>
        </div>
      ) : !isDataLoaded ? (
        <div className="py-4">
          <DataUploader />
        </div>
      ) : (
        children
      )}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}
