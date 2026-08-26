"use client";

import React, { createContext, useContext, useState, useMemo, useEffect, ReactNode } from "react";
import { Project, Salary, TimesheetEntry } from "../types/models";
import { EngineSettings, CalculationResult } from "../types/engine";
import { calculateFinancials } from "../engine/costEngine";
import { get, set } from "idb-keyval";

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
  const appendData = async (newProjects: Project[], newSalaries: Salary[], newTimesheets: TimesheetEntry[]) => {
    
    // Upsert Projects (by refCode)
    const projectMap = new Map(projects.map(p => [p.refCode, p]));
    newProjects.forEach(p => projectMap.set(p.refCode, p));
    const finalProjects = Array.from(projectMap.values());

    // Upsert Salaries (by employeeNo)
    const salaryMap = new Map(salaries.map(s => [s.employeeNo, s]));
    newSalaries.forEach(s => salaryMap.set(s.employeeNo, s));
    const finalSalaries = Array.from(salaryMap.values());

    // Safe Timesheet Merge: Overwrite ONLY the months included in the new upload
    const incomingMonths = new Set(newTimesheets.map(t => t.month));
    const preservedTimesheets = timesheets.filter(t => !incomingMonths.has(t.month));
    const finalTimesheets = [...preservedTimesheets, ...newTimesheets];

    // Update State
    setProjects(finalProjects);
    setSalaries(finalSalaries);
    setTimesheets(finalTimesheets);

    // Persist to DB
    await set("margin-projects", finalProjects);
    await set("margin-salaries", finalSalaries);
    await set("margin-timesheets", finalTimesheets);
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
      {children}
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
