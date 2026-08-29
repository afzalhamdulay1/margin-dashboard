"use client";

import React, { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { 
  Calculator, 
  Calendar, 
  Download, 
  Layers, 
  Coins, 
  TrendingUp, 
  HelpCircle,
  FileSpreadsheet,
  Info,
  X
} from "lucide-react";
import { exportToCSV } from "../../utils/csvExport";

export default function AuditPage() {
  const { calculatedData, isDataLoaded, settings } = useData();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [showFormulaDetails, setShowFormulaDetails] = useState<boolean>(true);
  const [activeInfo, setActiveInfo] = useState<{
    title: string;
    description: string;
    formula?: string;
    example?: string;
  } | null>(null);

  // Available months
  const availableMonths = useMemo(() => {
    if (!calculatedData) return [];
    return Object.keys(calculatedData.monthlyRates);
  }, [calculatedData]);

  // If "All" or a specific month is selected
  const auditRows = useMemo(() => {
    if (!calculatedData) return [];

    const monthsToProcess = selectedMonth === "All" 
      ? Object.keys(calculatedData.monthlyRates) 
      : [selectedMonth];

    const rows: {
      month: string;
      empNo: string;
      name: string;
      salary: number;
      totalHours: number;
      billableHours: number;
      nonBillableHours: number;
      directRate: number;
      indirectRate: number;
      loadedRate: number;
      productivity: number;
      indirectPool: number;
    }[] = [];

    for (const m of monthsToProcess) {
      const monthData = calculatedData.monthlyRates[m];
      if (!monthData) continue;

      for (const empNo in monthData.employeeStats) {
        const stats = monthData.employeeStats[empNo];
        const loadedRate = stats.directRate + monthData.indirectRate;

        rows.push({
          month: m,
          empNo: stats.employeeNo,
          name: stats.employeeName,
          salary: stats.salary,
          totalHours: stats.totalHours,
          billableHours: stats.billableHours,
          nonBillableHours: stats.nonBillableHours,
          directRate: stats.directRate,
          indirectRate: monthData.indirectRate,
          loadedRate,
          productivity: stats.productivity,
          indirectPool: monthData.indirectPool
        });
      }
    }

    // Sort by Month then Employee Name
    return rows.sort((a, b) => a.month.localeCompare(b.month) || a.name.localeCompare(b.name));
  }, [calculatedData, selectedMonth]);

  // Aggregate stats for current view
  const currentMonthSummary = useMemo(() => {
    if (!calculatedData || selectedMonth === "All") {
      if (!calculatedData) return null;
      // Compute overall averages across months
      let totalPool = 0;
      let totalBillable = 0;
      for (const m in calculatedData.monthlyRates) {
        totalPool += calculatedData.monthlyRates[m].indirectPool;
        totalBillable += calculatedData.monthlyRates[m].totalBillableHours;
      }
      return {
        month: "All Months (Aggregated)",
        indirectPool: totalPool,
        totalBillableHours: totalBillable,
        indirectRate: totalBillable > 0 ? totalPool / totalBillable : 0,
        overhead: settings.overheadPerMonth * Object.keys(calculatedData.monthlyRates).length
      };
    }

    const monthData = calculatedData.monthlyRates[selectedMonth];
    if (!monthData) return null;

    return {
      month: selectedMonth,
      indirectPool: monthData.indirectPool,
      totalBillableHours: monthData.totalBillableHours,
      indirectRate: monthData.indirectRate,
      overhead: settings.overheadPerMonth
    };
  }, [calculatedData, selectedMonth, settings]);

  const handleExportCSV = () => {
    const headers = [
      "Month",
      "Employee No",
      "Employee Name",
      "Monthly Salary (AED)",
      "Total Hours",
      "Billable Hours",
      "Non-Billable Hours",
      "Productivity (%)",
      "Direct Rate (AED/hr)",
      "Indirect Rate (AED/hr)",
      "Loaded Hourly Rate (AED/hr)"
    ];

    const data = auditRows.map(r => [
      r.month,
      r.empNo,
      r.name,
      r.salary,
      r.totalHours.toFixed(1),
      r.billableHours.toFixed(1),
      r.nonBillableHours.toFixed(1),
      (r.productivity * 100).toFixed(1) + "%",
      r.directRate.toFixed(2),
      r.indirectRate.toFixed(2),
      r.loadedRate.toFixed(2)
    ]);

    exportToCSV(`cost-rate-audit-${selectedMonth.replace(/\s+/g, "_")}`, [headers, ...data]);
  };

  if (!isDataLoaded || !calculatedData) {
    return (
      <div className="p-8 text-center text-slate-400">
        Please upload datasets or load sample data from the Upload page.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Calculator className="w-6 h-6 text-indigo-400" />
            Cost Rate Audit & Mathematical Breakdown
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Transparent step-by-step verification of how direct and indirect hourly rates are calculated.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-medium border border-white/10 transition-colors"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            Export CSV
          </button>

          {/* Month Selector */}
          <div className="flex items-center gap-2 bg-slate-900 border border-white/10 rounded-lg px-3 py-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter by month"
              className="bg-transparent text-sm text-slate-200 outline-none cursor-pointer"
            >
              <option value="All" className="bg-slate-900 text-white">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m} className="bg-slate-900 text-white">
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Formula & Explanatory Banner */}
      <div className="p-5 border border-indigo-500/30 bg-indigo-950/20 rounded-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-400" />
            <h2 className="font-semibold text-white">The Cost Accounting Formulas</h2>
          </div>
          <button
            onClick={() => setShowFormulaDetails(!showFormulaDetails)}
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            {showFormulaDetails ? "Hide Formulas" : "Show Formulas"}
          </button>
        </div>

        {showFormulaDetails && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 text-xs text-slate-300">
            <div className="p-3 bg-slate-900/80 rounded-lg border border-white/5 space-y-1">
              <span className="font-bold text-indigo-300 block">1. Direct Hourly Rate</span>
              <p className="font-mono text-slate-200">Direct Rate = Monthly Salary ÷ Total Hours</p>
              <p className="text-slate-400">Calculated per employee per month based on their logged hours.</p>
            </div>

            <div className="p-3 bg-slate-900/80 rounded-lg border border-white/5 space-y-1">
              <span className="font-bold text-indigo-300 block">2. Indirect Cost Pool</span>
              <p className="font-mono text-slate-200">Pool = 0-hr Staff + (Non-Billable × Direct Rate) + Overhead</p>
              <p className="text-slate-400">Absorbs management salaries, unbillable time, and fixed agency overhead.</p>
            </div>

            <div className="p-3 bg-slate-900/80 rounded-lg border border-white/5 space-y-1">
              <span className="font-bold text-indigo-300 block">3. Loaded Hourly Cost</span>
              <p className="font-mono text-slate-200">Loaded Rate = Direct Rate + (Pool ÷ Billable Hours)</p>
              <p className="text-slate-400">The exact hourly rate used to cost billable client projects.</p>
            </div>
          </div>
        )}
      </div>

      {/* Summary KPI Cards for Selected Month */}
      {currentMonthSummary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-white/10 bg-slate-900/50 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Indirect Cost Pool</span>
              <Layers className="w-4 h-4 text-indigo-400" />
            </div>
            <p className="text-xl font-bold text-white">
              AED {Math.round(currentMonthSummary.indirectPool).toLocaleString()}
            </p>
            <p className="text-xs text-slate-500 mt-1">Includes overhead & unbillable time</p>
          </div>

          <div className="p-4 rounded-xl border border-white/10 bg-slate-900/50 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Total Billable Hours</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-xl font-bold text-emerald-400">
              {currentMonthSummary.totalBillableHours.toFixed(1)} hrs
            </p>
            <p className="text-xs text-slate-500 mt-1">Direct project delivery hours</p>
          </div>

          <div className="p-4 rounded-xl border border-white/10 bg-slate-900/50 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-400">Indirect Hourly Rate</span>
                <button
                  onClick={() => setActiveInfo({
                    title: "Indirect Hourly Rate (Overhead Surcharge)",
                    description: "The overhead rate added to every billable client hour to absorb company overhead, management salaries, and unbillable staff time.",
                    formula: "Indirect Cost Pool / Total Billable Hours in Month",
                    example: "441,600 AED Pool / 1,200 Billable Hours = AED 368.00 / hr"
                  })}
                  className="text-slate-500 hover:text-amber-400"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
              <Coins className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-xl font-bold text-amber-400">
              AED {currentMonthSummary.indirectRate.toFixed(2)} / hr
            </p>
            <p className="text-xs text-slate-500 mt-1">Pool ÷ Billable Hours</p>
          </div>

          <div className="p-4 rounded-xl border border-white/10 bg-slate-900/50 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Monthly Overhead Set</span>
              <FileSpreadsheet className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-xl font-bold text-purple-300">
              AED {currentMonthSummary.overhead.toLocaleString()}
            </p>
            <p className="text-xs text-slate-500 mt-1">Adjustable in Settings</p>
          </div>
        </div>
      )}

      {/* Main Audit Data Table with Fixed Height & Sticky Header */}
      <div className="border border-white/10 rounded-xl bg-slate-900/50 backdrop-blur-sm overflow-hidden shadow-lg">
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
          <div>
            <h2 className="text-base font-semibold text-white">Rate Audit Breakdown by Employee</h2>
            <p className="text-xs text-slate-400 mt-0.5">Scroll through monthly loaded rate allocations</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono font-medium">
            {auditRows.length} records
          </span>
        </div>

        {/* Scrollable Container with Fixed Max Height */}
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto divide-y divide-white/5 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
          <table className="w-full text-left text-sm text-slate-300 relative">
            <thead className="bg-slate-950 text-xs uppercase text-slate-400 border-b border-white/10 sticky top-0 z-20 shadow-md">
              <tr>
                <th className="px-4 py-3.5 bg-slate-950">Month</th>
                <th className="px-4 py-3.5 bg-slate-950">Employee</th>
                <th className="px-4 py-3.5 bg-slate-950 text-right">Salary (AED)</th>
                <th className="px-4 py-3.5 bg-slate-950 text-right">Total Hrs</th>
                <th className="px-4 py-3.5 bg-slate-950 text-right">Billable</th>
                <th className="px-4 py-3.5 bg-slate-950 text-right">
                  <span className="inline-flex items-center gap-1 justify-end">
                    Utilization
                    <button
                      onClick={() => setActiveInfo({
                        title: "Employee Monthly Utilization %",
                        description: "The percentage of this employee's working hours spent on paying client projects in this specific month.",
                        formula: "(Billable Hours / Total Hours Logged) * 100",
                        example: "80.0 Billable Hours / 100.0 Total Hours = 80.0% Utilization"
                      })}
                      className="text-slate-500 hover:text-emerald-400"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </th>
                <th className="px-4 py-3.5 bg-slate-950 text-right">
                  <span className="inline-flex items-center gap-1 justify-end">
                    Direct Rate
                    <button
                      onClick={() => setActiveInfo({
                        title: "Direct Hourly Rate",
                        description: "How much 1 hour of this employee's direct salary costs the company in this specific month.",
                        formula: "Monthly Salary / Total Logged Hours in Month",
                        example: "18,000 AED / 100 hrs = AED 180.00 / hr"
                      })}
                      className="text-slate-500 hover:text-slate-200"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </th>
                <th className="px-4 py-3.5 bg-slate-950 text-right">
                  <span className="inline-flex items-center gap-1 justify-end">
                    Indirect Rate
                    <button
                      onClick={() => setActiveInfo({
                        title: "Monthly Indirect Rate",
                        description: "The shared company overhead rate applied equally to all billable hours in this month.",
                        formula: "Indirect Cost Pool / Total Billable Hours in Month",
                        example: "AED 368.00 / hr added to all billable client hours"
                      })}
                      className="text-slate-500 hover:text-amber-400"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </th>
                <th className="px-4 py-3.5 bg-slate-950 text-right text-indigo-400 font-bold">
                  <span className="inline-flex items-center gap-1 justify-end">
                    Loaded Rate
                    <button
                      onClick={() => setActiveInfo({
                        title: "Loaded Hourly Rate",
                        description: "The true total hourly rate used to cost client projects. Combines the employee's direct salary rate with their share of company overhead.",
                        formula: "Direct Hourly Rate + Indirect Hourly Rate",
                        example: "180.00 Direct + 368.00 Indirect = AED 548.00 / hr"
                      })}
                      className="text-slate-500 hover:text-indigo-300"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {auditRows.map((row, idx) => (
                <tr key={`${row.month}-${row.empNo}-${idx}`} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 text-slate-400 text-xs font-mono">{row.month}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{row.name}</div>
                    <div className="text-xs text-slate-500 font-mono">#{row.empNo}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {row.salary > 0 ? `AED ${row.salary.toLocaleString()}` : <span className="text-slate-500">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-200 font-mono">{row.totalHours.toFixed(1)}</td>
                  <td className="px-4 py-3 text-right text-emerald-400 font-mono">{row.billableHours.toFixed(1)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                      row.productivity >= 0.7 
                        ? "bg-emerald-500/10 text-emerald-400" 
                        : row.productivity > 0 
                        ? "bg-amber-500/10 text-amber-400" 
                        : "bg-slate-800 text-slate-400"
                    }`}>
                      {(row.productivity * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-300 font-mono">
                    {row.directRate > 0 ? `AED ${row.directRate.toFixed(2)}` : "AED 0.00"}
                  </td>
                  <td className="px-4 py-3 text-right text-amber-400/90 font-mono">
                    AED {row.indirectRate.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-indigo-300 font-mono">
                    AED {row.loadedRate.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Dialog Modal */}
      {activeInfo && (
        <div className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm w-screen h-screen">
          <div className="bg-slate-900 border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl relative my-auto animate-in duration-200">
            <button
              onClick={() => setActiveInfo(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                <Info className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">{activeInfo.title}</h3>
            </div>

            <p className="text-slate-300 text-sm leading-relaxed mb-4">
              {activeInfo.description}
            </p>

            {activeInfo.formula && (
              <div className="mb-3 p-3 rounded-xl bg-slate-950 border border-white/5">
                <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider block mb-1">
                  Formula
                </span>
                <code className="text-xs font-mono text-slate-200">
                  {activeInfo.formula}
                </code>
              </div>
            )}

            {activeInfo.example && (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                  Example from Dataset
                </span>
                <p className="text-xs text-slate-300">
                  {activeInfo.example}
                </p>
              </div>
            )}

            <button
              onClick={() => setActiveInfo(null)}
              className="mt-5 w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-xl text-sm transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
