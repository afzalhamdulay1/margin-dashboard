"use client";

import React, { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { Users, TrendingUp, TrendingDown, Calendar, Download, Search } from "lucide-react";
import { exportToCSV } from "../../utils/csvExport";

export default function ProductivityPage() {
  const { calculatedData, isDataLoaded } = useData();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState<string>("" );

  if (!isDataLoaded || !calculatedData) {
    return (
      <div className="text-slate-400">
        Please upload data on the dashboard first to view productivity metrics.
      </div>
    );
  }

  const { monthlyRates } = calculatedData;
  const availableMonths = Object.keys(monthlyRates);

  // Aggregate stats either globally or for a specific month
  const aggregatedStats: Record<string, {
    employeeNo: string;
    employeeName: string;
    totalHours: number;
    billableHours: number;
    nonBillableHours: number;
    productivity: number;
  }> = {};

  const monthsToProcess = selectedMonth === "All" ? availableMonths : [selectedMonth];

  for (const month of monthsToProcess) {
    const monthData = monthlyRates[month];
    for (const empNo in monthData.employeeStats) {
      const stats = monthData.employeeStats[empNo];
      
      if (!aggregatedStats[empNo]) {
        aggregatedStats[empNo] = {
          employeeNo: stats.employeeNo,
          employeeName: stats.employeeName,
          totalHours: 0,
          billableHours: 0,
          nonBillableHours: 0,
          productivity: 0
        };
      }
      
      aggregatedStats[empNo].totalHours += stats.totalHours;
      aggregatedStats[empNo].billableHours += stats.billableHours;
      aggregatedStats[empNo].nonBillableHours += stats.nonBillableHours;
    }
  }

  // Recalculate YTD productivity
  for (const empNo in aggregatedStats) {
    const st = aggregatedStats[empNo];
    st.productivity = st.totalHours > 0 ? st.billableHours / st.totalHours : 0;
  }

  // Convert to array and sort by productivity descending
  const leaderboard = Object.values(aggregatedStats)
    .filter(e => e.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || e.employeeNo.includes(searchTerm))
    .sort((a, b) => b.productivity - a.productivity);

  const formatPercent = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }).format(val);

  const handleExportCSV = () => {
    const headers = ["Rank", "Employee No", "Employee Name", "Total Hours", "Billable Hours", "Non-Billable Hours", "Utilization (%)"];
    const rows = leaderboard.map((e, idx) => [
      idx + 1,
      e.employeeNo,
      e.employeeName,
      e.totalHours.toFixed(1),
      e.billableHours.toFixed(1),
      e.nonBillableHours.toFixed(1),
      (e.productivity * 100).toFixed(1) + "%"
    ]);
    exportToCSV(`employee-productivity-${selectedMonth}`, [headers, ...rows]);
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">Employee Productivity</h1>
          <p className="text-slate-400 mt-1 text-sm">Utilization leaderboard based on Billable vs Total logged hours.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="flex items-center gap-2 bg-slate-900 border border-white/10 rounded-lg px-3 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search team member..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-slate-200 outline-none w-36 placeholder:text-slate-500"
            />
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-white/10 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            Export CSV
          </button>

          <div className="flex items-center gap-2 bg-slate-900/50 backdrop-blur-md border border-white/10 rounded-lg p-1.5">
            <div className="px-2 text-slate-400">
              <Calendar className="w-4 h-4" />
            </div>
            <select 
              value={selectedMonth} 
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter by month"
              className="bg-transparent border-none text-slate-200 text-sm focus:ring-0 outline-none cursor-pointer pr-4"
            >
              <option value="All" className="bg-slate-900">All Time (YTD)</option>
              {availableMonths.map(m => (
                <option key={m} value={m} className="bg-slate-900">{m}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-300">
            <thead className="text-xs text-slate-400 uppercase bg-slate-950/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-semibold">Rank</th>
                <th className="px-6 py-4 font-semibold">Employee</th>
                <th className="px-6 py-4 font-semibold text-right">Total Hours</th>
                <th className="px-6 py-4 font-semibold text-right text-indigo-300">Billable Hours</th>
                <th className="px-6 py-4 font-semibold text-right text-rose-300">Non-Billable</th>
                <th className="px-6 py-4 font-semibold text-right">Utilization (Prod.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {leaderboard.map((emp, index) => (
                <tr key={emp.employeeNo} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        index < 3 ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {index + 1}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-800 rounded-full text-slate-400">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        {emp.employeeName}
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{emp.employeeNo}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap font-medium">
                    {emp.totalHours.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap text-indigo-400 font-medium">
                    {emp.billableHours.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap text-rose-400">
                    {emp.nonBillableHours.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <span className={`text-base font-bold ${
                        emp.productivity >= 0.75 ? 'text-emerald-400' :
                        emp.productivity >= 0.50 ? 'text-blue-400' :
                        'text-rose-400'
                      }`}>
                        {formatPercent(emp.productivity)}
                      </span>
                      {emp.productivity >= 0.75 ? (
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-rose-500" />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {leaderboard.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500 italic">
                    No hours logged for the selected period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
