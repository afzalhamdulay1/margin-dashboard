"use client";

import React, { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { 
  DollarSign, 
  Clock, 
  TrendingUp, 
  Briefcase,
  AlertTriangle,
  Calendar,
  Info,
  X
} from "lucide-react";
import { DashboardMetrics } from "../../types/engine";

export default function DashboardOverview() {
  const { calculatedData, isDataLoaded, timesheets, settings } = useData();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [activeInfo, setActiveInfo] = useState<{
    title: string;
    description: string;
    formula?: string;
    example?: string;
  } | null>(null);

  const displayMetrics = useMemo(() => {
    if (!calculatedData) return null;

    if (selectedMonth === "All") {
      return calculatedData.metrics;
    }

    // Compute dynamic metrics for the selected month
    const monthData = calculatedData.monthlyRates[selectedMonth];
    if (!monthData) return calculatedData.metrics; // fallback

    let monthCost = 0;
    let monthRevenue = 0;
    let monthTotalHours = 0;
    let monthBillableHours = 0;

    // To compute revenue, we need the effective hourly rate of each project
    const projectRates: Record<string, number> = {};
    for (const ref in calculatedData.projects) {
      const p = calculatedData.projects[ref];
      projectRates[ref] = p.totalHours > 0 ? p.price / p.totalHours : 0;
    }

    // Loop through all timesheets in the selected month
    for (const t of timesheets) {
      if (t.month !== selectedMonth) continue;
      
      monthTotalHours += t.hours;
      
      const isBillable = settings.billableCategories.includes(t.category);
      if (isBillable) {
        monthBillableHours += t.hours;
      }

      // Cost = hours * (directRate + indirectRate) for that employee in that month
      const empStats = monthData.employeeStats[t.employeeNo];
      if (empStats) {
        monthCost += t.hours * (empStats.directRate + monthData.indirectRate);
      }

      // Revenue = hours * project effective rate
      if (isBillable && t.refCode && projectRates[t.refCode]) {
        monthRevenue += t.hours * projectRates[t.refCode];
      }
    }

    return {
      totalRevenue: monthRevenue,
      totalCost: monthCost,
      netProfit: monthRevenue - monthCost,
      overallMargin: monthRevenue > 0 ? (monthRevenue - monthCost) / monthRevenue : 0,
      totalHours: monthTotalHours,
      totalBillableHours: monthBillableHours,
    } as DashboardMetrics;

  }, [calculatedData, selectedMonth, timesheets, settings]);

  if (!isDataLoaded || !calculatedData || !displayMetrics) {
    return null;
  }

  // Get available months for filter dropdown
  const availableMonths = Object.keys(calculatedData.monthlyRates);

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(val);
  
  const formatPercent = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }).format(val);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Executive Summary</h2>
          <p className="text-slate-400 mt-1">High-level financial and productivity metrics across the agency.</p>
        </div>
        
        <div className="mt-4 md:mt-0 flex items-center gap-2 bg-slate-900/50 backdrop-blur-md border border-white/10 rounded-lg p-1.5">
          <div className="px-2 text-slate-400">
            <Calendar className="w-4 h-4" />
          </div>
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-transparent border-none text-slate-200 text-sm focus:ring-0 outline-none cursor-pointer pr-4"
          >
            <option value="All" className="bg-slate-900">All Time (YTD)</option>
            {availableMonths.map(m => (
              <option key={m} value={m} className="bg-slate-900">{m}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="group bg-slate-900/50 backdrop-blur-xl border border-white/5 hover:border-white/10 hover:bg-slate-800/50 p-6 rounded-2xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-[50px] -z-10 group-hover:bg-emerald-500/20 transition-all duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl shadow-inner border border-emerald-500/20">
                <DollarSign className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-medium text-slate-400 tracking-wide uppercase">Total Revenue</h3>
            </div>
            <button
              onClick={() => setActiveInfo({
                title: "Total Revenue",
                description: "The total commercial contract value earned by selling client projects.",
                formula: "Sum of all 11 Project Prices from project-prices-2025.xlsx",
                example: "If 11 projects were sold in 2025, Total Revenue = AED 5,012,000.00"
              })}
              className="p-1 rounded-full text-slate-500 hover:text-emerald-400 hover:bg-white/5 transition-colors"
              title="Learn what this means"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="text-3xl font-display font-bold text-white tracking-tight">{formatCurrency(displayMetrics.totalRevenue)}</div>
        </div>

        {/* Total Cost */}
        <div className="group bg-slate-900/50 backdrop-blur-xl border border-white/5 hover:border-white/10 hover:bg-slate-800/50 p-6 rounded-2xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 blur-[50px] -z-10 group-hover:bg-rose-500/20 transition-all duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl shadow-inner border border-rose-500/20">
                <Briefcase className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-medium text-slate-400 tracking-wide uppercase">Total Loaded Cost</h3>
            </div>
            <button
              onClick={() => setActiveInfo({
                title: "Total Loaded Cost",
                description: "The true total money spent on employee salaries and operational overhead to deliver the work.",
                formula: "Sum of (Hours on Project * (Direct Hourly Rate + Indirect Hourly Rate))",
                example: "When monthly fixed overhead is set to 0 AED, this matches the exact 2,400,000 AED annual salary payroll."
              })}
              className="p-1 rounded-full text-slate-500 hover:text-rose-400 hover:bg-white/5 transition-colors"
              title="Learn what this means"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="text-3xl font-display font-bold text-white tracking-tight">{formatCurrency(displayMetrics.totalCost)}</div>
        </div>

        {/* Net Profit */}
        <div className="group bg-slate-900/50 backdrop-blur-xl border border-white/5 hover:border-white/10 hover:bg-slate-800/50 p-6 rounded-2xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[50px] -z-10 group-hover:bg-indigo-500/20 transition-all duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl shadow-inner border border-indigo-500/20">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-medium text-slate-400 tracking-wide uppercase">Net Profit</h3>
            </div>
            <button
              onClick={() => setActiveInfo({
                title: "Net Profit",
                description: "The pure profit left over in the company bank account after paying all employee salaries and delivery expenses.",
                formula: "Total Revenue - Total Loaded Cost",
                example: "5,012,000 AED (Revenue) - 2,400,000 AED (Cost) = 2,612,000 AED Net Profit"
              })}
              className="p-1 rounded-full text-slate-500 hover:text-indigo-400 hover:bg-white/5 transition-colors"
              title="Learn what this means"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="text-3xl font-display font-bold text-white tracking-tight">{formatCurrency(displayMetrics.netProfit)}</div>
        </div>

        {/* Overall Margin */}
        <div className="group bg-slate-900/50 backdrop-blur-xl border border-white/5 hover:border-white/10 hover:bg-slate-800/50 p-6 rounded-2xl transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-[50px] -z-10 group-hover:bg-blue-500/20 transition-all duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl shadow-inner border border-blue-500/20">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-medium text-slate-400 tracking-wide uppercase">Overall Margin</h3>
            </div>
            <button
              onClick={() => setActiveInfo({
                title: "Overall Margin %",
                description: "The percentage of revenue kept as clean profit. Shows how many AED of profit the agency kept for every 100 AED earned.",
                formula: "(Net Profit / Total Revenue) * 100",
                example: "(2,612,000 / 5,012,000) = 52.1%. Out of every 100 AED earned, the agency keeps 52.10 AED profit."
              })}
              className="p-1 rounded-full text-slate-500 hover:text-blue-400 hover:bg-white/5 transition-colors"
              title="Learn what this means"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="text-3xl font-display font-bold text-white tracking-tight">{formatPercent(displayMetrics.overallMargin)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Total Hours */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 p-6 rounded-2xl flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wide">Total Agency Hours</h3>
              <button
                onClick={() => setActiveInfo({
                  title: "Total Agency Hours",
                  description: "The sum of all hours logged by all employees across the full year, including client projects, meetings, training, and paid leave.",
                  formula: "Sum of all hours in timesheet-2025.xlsx",
                  example: "562 timesheet rows across 12 employees = 19,815 Total Hours"
                })}
                className="text-slate-500 hover:text-slate-300 transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-3xl font-display font-bold text-white">{displayMetrics.totalHours.toLocaleString()} h</div>
          </div>
          <div className="p-3 bg-white/5 rounded-full text-slate-300">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Billable Hours */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 p-6 rounded-2xl flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wide">Total Billable Hours</h3>
              <button
                onClick={() => setActiveInfo({
                  title: "Total Billable Hours & Utilization",
                  description: "Hours spent directly delivering revenue-generating client work (Projects, Enhancements, Hosting) vs internal fixed costs.",
                  formula: "Utilization % = (Billable Hours / Total Hours) * 100",
                  example: "15,266 Billable Hours / 19,815 Total Hours = 77.0% Utilization Rate"
                })}
                className="text-slate-500 hover:text-slate-300 transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-3xl font-display font-bold text-white">{displayMetrics.totalBillableHours.toLocaleString()} h</div>
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-slate-400 mb-1">Utilization</div>
            <div className="text-xl font-bold text-emerald-400">
              {formatPercent(displayMetrics.totalHours > 0 ? displayMetrics.totalBillableHours / displayMetrics.totalHours : 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Info Dialog Modal */}
      {activeInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl relative animate-in zoom-in-95 duration-200">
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
