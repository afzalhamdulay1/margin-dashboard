"use client";

import React, { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { PieChart, Calendar, AlertCircle, Grid, Download, List } from "lucide-react";
import { exportToCSV } from "../../utils/csvExport";

interface CategoryStat {
  category: string;
  hours: number;
  cost: number;
  isBillable: boolean;
}

export default function CategoriesPage() {
  const { calculatedData, isDataLoaded, timesheets, settings } = useData();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [activeTab, setActiveTab] = useState<"summary" | "matrix">("summary");

  // Summary Category Stats
  const categoryStats = useMemo(() => {
    if (!calculatedData || !timesheets) return [];

    const statsMap: Record<string, CategoryStat> = {};

    for (const t of timesheets) {
      if (selectedMonth !== "All" && t.month !== selectedMonth) continue;

      if (!statsMap[t.category]) {
        statsMap[t.category] = {
          category: t.category,
          hours: 0,
          cost: 0,
          isBillable: settings.billableCategories.includes(t.category)
        };
      }

      statsMap[t.category].hours += t.hours;

      // Calculate cost
      const monthData = calculatedData.monthlyRates[t.month];
      if (monthData) {
        const empStats = monthData.employeeStats[t.employeeNo];
        if (empStats) {
          statsMap[t.category].cost += t.hours * (empStats.directRate + monthData.indirectRate);
        }
      }
    }

    return Object.values(statsMap).sort((a, b) => b.hours - a.hours);
  }, [calculatedData, timesheets, selectedMonth, settings]);

  // Employee x Category Matrix
  const matrixData = useMemo(() => {
    if (!timesheets || timesheets.length === 0) return { categories: [], employees: [], matrix: {} };

    // Get unique categories sorted (billable first, then internal)
    const catSet = new Set<string>();
    const empMap = new Map<string, { name: string; dept: string }>();

    for (const t of timesheets) {
      if (selectedMonth !== "All" && t.month !== selectedMonth) continue;
      catSet.add(t.category);
      if (!empMap.has(t.employeeNo)) {
        empMap.set(t.employeeNo, { name: t.employeeName, dept: t.department });
      }
    }

    const categories = Array.from(catSet).sort((a, b) => {
      const aBillable = settings.billableCategories.includes(a);
      const bBillable = settings.billableCategories.includes(b);
      if (aBillable && !bBillable) return -1;
      if (!aBillable && bBillable) return 1;
      return a.localeCompare(b);
    });

    const employees = Array.from(empMap.entries()).map(([empNo, info]) => ({
      empNo,
      name: info.name,
      dept: info.dept
    })).sort((a, b) => a.dept.localeCompare(b.dept) || a.name.localeCompare(b.name));

    // Matrix: empNo -> category -> hours
    const matrix: Record<string, Record<string, number>> = {};
    for (const emp of employees) {
      matrix[emp.empNo] = {};
      for (const cat of categories) {
        matrix[emp.empNo][cat] = 0;
      }
    }

    for (const t of timesheets) {
      if (selectedMonth !== "All" && t.month !== selectedMonth) continue;
      if (matrix[t.employeeNo] && matrix[t.employeeNo][t.category] !== undefined) {
        matrix[t.employeeNo][t.category] += t.hours;
      }
    }

    return { categories, employees, matrix };
  }, [timesheets, selectedMonth, settings]);

  const handleExportCSV = () => {
    if (activeTab === "summary") {
      const headers = ["Category", "Total Hours", "% of Total Time", "Loaded Cost (AED)", "Type"];
      const totalHrs = categoryStats.reduce((sum, c) => sum + c.hours, 0);
      const rows = categoryStats.map(s => [
        s.category,
        s.hours.toFixed(1),
        ((s.hours / (totalHrs || 1)) * 100).toFixed(1) + "%",
        Math.round(s.cost),
        s.isBillable ? "Billable" : "Non-Billable"
      ]);
      exportToCSV(`categories-summary-${selectedMonth}`, [headers, ...rows]);
    } else {
      const headers = ["Employee No", "Employee Name", "Department", ...matrixData.categories, "Total Hours"];
      const rows = matrixData.employees.map(emp => {
        let empTotal = 0;
        const catHours = matrixData.categories.map(c => {
          const h = matrixData.matrix[emp.empNo]?.[c] || 0;
          empTotal += h;
          return h > 0 ? h.toFixed(1) : "-";
        });
        return [emp.empNo, emp.name, emp.dept, ...catHours, empTotal.toFixed(1)];
      });
      exportToCSV(`employee-category-matrix-${selectedMonth}`, [headers, ...rows]);
    }
  };

  if (!isDataLoaded || !calculatedData) {
    return (
      <div className="text-slate-400">
        Please upload data on the dashboard first to view category metrics.
      </div>
    );
  }

  const availableMonths = Object.keys(calculatedData.monthlyRates);
  const totalHours = categoryStats.reduce((sum, c) => sum + c.hours, 0);
  
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(val);
  
  const formatPercent = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }).format(val);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">Category Breakdown & Matrix</h1>
          <p className="text-slate-400 mt-1 text-sm">Analyze where agency time and cost is being spent across categories.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Switcher */}
          <div className="flex bg-slate-900 border border-white/10 rounded-lg p-1">
            <button
              onClick={() => setActiveTab("summary")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === "summary" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Summary Table
            </button>
            <button
              onClick={() => setActiveTab("matrix")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === "matrix" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Employee × Category Matrix
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-white/10 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            Export CSV
          </button>

          {/* Month Filter */}
          <div className="flex items-center gap-2 bg-slate-900/50 backdrop-blur-md border border-white/10 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter by month"
              className="bg-transparent border-none text-slate-200 text-xs focus:ring-0 outline-none cursor-pointer pr-2"
            >
              <option value="All" className="bg-slate-900">All Time (YTD)</option>
              {availableMonths.map(m => (
                <option key={m} value={m} className="bg-slate-900">{m}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {activeTab === "summary" ? (
        /* Summary Table */
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-300">
              <thead className="text-xs text-slate-400 uppercase bg-slate-950/50 border-b border-white/5">
                <tr>
                  <th className="px-6 py-4 font-semibold tracking-wider">Category</th>
                  <th className="px-6 py-4 font-semibold tracking-wider text-right">Total Hours</th>
                  <th className="px-6 py-4 font-semibold tracking-wider text-right">% of Total Time</th>
                  <th className="px-6 py-4 font-semibold tracking-wider text-right">Loaded Cost</th>
                  <th className="px-6 py-4 font-semibold tracking-wider text-center">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {categoryStats.map((stat) => (
                  <tr key={stat.category} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-200">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${stat.isBillable ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'}`}>
                          {stat.isBillable ? <PieChart className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                        </div>
                        {stat.category}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap text-lg font-display font-medium text-white">
                      {stat.hours.toLocaleString()} h
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2 text-slate-300">
                        {formatPercent(totalHours > 0 ? stat.hours / totalHours : 0)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap font-medium text-rose-400">
                      {formatCurrency(stat.cost)}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <span className={`text-xs px-2.5 py-1 rounded-md border font-medium ${
                        stat.isBillable 
                          ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                          : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                      }`}>
                        {stat.isBillable ? 'Billable' : 'Non-Billable'}
                      </span>
                    </td>
                  </tr>
                ))}
                {categoryStats.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500 italic">
                      No hours logged for the selected period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Employee x Category Pivot Matrix */
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Employee × Category Pivot Matrix (Logged Hours)</h2>
            <span className="text-xs text-slate-400">{matrixData.employees.length} team members</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 uppercase text-slate-400 border-b border-white/10">
                <tr>
                  <th className="px-4 py-3 sticky left-0 bg-slate-950 z-10">Employee</th>
                  <th className="px-3 py-3">Dept</th>
                  {matrixData.categories.map(c => (
                    <th 
                      key={c} 
                      className={`px-3 py-3 text-right whitespace-nowrap ${
                        settings.billableCategories.includes(c) ? "text-indigo-400 font-bold" : "text-slate-400"
                      }`}
                    >
                      {c}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right text-emerald-400 font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {matrixData.employees.map(emp => {
                  let rowTotal = 0;
                  return (
                    <tr key={emp.empNo} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-medium text-white sticky left-0 bg-slate-900/90 whitespace-nowrap">
                        {emp.name}
                      </td>
                      <td className="px-3 py-3 text-slate-400 text-xs">
                        {emp.dept}
                      </td>
                      {matrixData.categories.map(c => {
                        const h = matrixData.matrix[emp.empNo]?.[c] || 0;
                        rowTotal += h;
                        return (
                          <td 
                            key={c} 
                            className={`px-3 py-3 text-right font-mono ${
                              h > 0 
                                ? settings.billableCategories.includes(c) 
                                  ? "text-indigo-300 font-medium" 
                                  : "text-slate-300"
                                : "text-slate-600"
                            }`}
                          >
                            {h > 0 ? h.toFixed(1) : "—"}
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-right font-bold text-emerald-400 font-mono">
                        {rowTotal.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
