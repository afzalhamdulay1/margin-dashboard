"use client";

import React, { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { Building2, Calendar, TrendingUp, TrendingDown, ChevronDown, ChevronRight, Download } from "lucide-react";
import { exportToCSV } from "../../utils/csvExport";

interface DepartmentStat {
  department: string;
  totalHours: number;
  billableHours: number;
  cost: number;
  employees: Set<string>;
}

export default function DepartmentsPage() {
  const { calculatedData, isDataLoaded, timesheets, settings } = useData();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");

  const [expandedDept, setExpandedDept] = useState<string | null>(null);

  const toggleExpand = (dept: string) => {
    if (expandedDept === dept) {
      setExpandedDept(null);
    } else {
      setExpandedDept(dept);
    }
  };

  const departmentStats = useMemo(() => {
    if (!calculatedData || !timesheets) return [];

    const statsMap: Record<string, DepartmentStat & { employeeDetails: Record<string, { name: string; hours: number; billable: number; cost: number }> }> = {};

    for (const t of timesheets) {
      if (selectedMonth !== "All" && t.month !== selectedMonth) continue;

      const dept = t.department || "Unassigned";

      if (!statsMap[dept]) {
        statsMap[dept] = {
          department: dept,
          totalHours: 0,
          billableHours: 0,
          cost: 0,
          employees: new Set(),
          employeeDetails: {}
        };
      }

      const stat = statsMap[dept];
      stat.employees.add(t.employeeNo);
      stat.totalHours += t.hours;
      
      if (!stat.employeeDetails[t.employeeNo]) {
        stat.employeeDetails[t.employeeNo] = { name: t.employeeName, hours: 0, billable: 0, cost: 0 };
      }
      stat.employeeDetails[t.employeeNo].hours += t.hours;

      const isBillable = settings.billableCategories.includes(t.category);
      if (isBillable) {
        stat.billableHours += t.hours;
        stat.employeeDetails[t.employeeNo].billable += t.hours;
      }

      // Calculate loaded cost for this specific entry
      const monthData = calculatedData.monthlyRates[t.month];
      if (monthData) {
        const empStats = monthData.employeeStats[t.employeeNo];
        if (empStats) {
          const entryCost = t.hours * (empStats.directRate + monthData.indirectRate);
          stat.cost += entryCost;
          stat.employeeDetails[t.employeeNo].cost += entryCost;
        }
      }
    }

    return Object.values(statsMap).sort((a, b) => b.totalHours - a.totalHours).map(s => ({
      ...s,
      employeeDetailsList: Object.values(s.employeeDetails).sort((a, b) => b.hours - a.hours)
    }));
  }, [calculatedData, timesheets, selectedMonth, settings]);

  if (!isDataLoaded || !calculatedData) {
    return (
      <div className="text-slate-400">
        Please upload data on the dashboard first to view department metrics.
      </div>
    );
  }

  const availableMonths = Object.keys(calculatedData.monthlyRates);
  const totalAgencyCost = departmentStats.reduce((sum, d) => sum + d.cost, 0);

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(val);
  
  const formatPercent = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }).format(val);

  const handleExportCSV = () => {
    const headers = ["Department", "Headcount", "Total Hours", "Billable Hours", "Utilization (%)", "Total Loaded Cost (AED)", "% of Agency Cost"];
    const rows = departmentStats.map(s => {
      const util = s.totalHours > 0 ? (s.billableHours / s.totalHours) * 100 : 0;
      const costShare = totalAgencyCost > 0 ? (s.cost / totalAgencyCost) * 100 : 0;
      return [
        s.department,
        s.employees.size,
        s.totalHours.toFixed(1),
        s.billableHours.toFixed(1),
        util.toFixed(1) + "%",
        Math.round(s.cost),
        costShare.toFixed(1) + "%"
      ];
    });
    exportToCSV(`department-breakdown-${selectedMonth}`, [headers, ...rows]);
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">Department Drill-down</h1>
          <p className="text-slate-400 mt-1 text-sm">Analyze cost, hours, and utilization across agency departments.</p>
        </div>
        
        <div className="flex items-center gap-3">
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
                <th className="px-6 py-4 font-semibold tracking-wider">Department</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-center">Headcount</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-right">Total Hours</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-right">Billable Hours</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-right">Utilization</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-right">Total Loaded Cost</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-right">% of Agency Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {departmentStats.map((stat) => {
                const utilization = stat.totalHours > 0 ? stat.billableHours / stat.totalHours : 0;
                const isExpanded = expandedDept === stat.department;
                
                return (
                  <React.Fragment key={stat.department}>
                    <tr 
                      className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                      onClick={() => toggleExpand(stat.department)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="text-slate-500">
                            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </div>
                          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                            <Building2 className="w-4 h-4" />
                          </div>
                          {stat.department}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 text-xs font-bold bg-slate-800 text-slate-300 rounded-md">
                          {stat.employees.size}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap text-lg font-display font-medium text-white">
                        {stat.totalHours.toLocaleString()} h
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap text-indigo-400 font-medium">
                        {stat.billableHours.toLocaleString()} h
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <span className={`text-sm font-bold ${
                            utilization >= 0.75 ? 'text-emerald-400' :
                            utilization >= 0.50 ? 'text-blue-400' :
                            'text-rose-400'
                          }`}>
                            {formatPercent(utilization)}
                          </span>
                          {utilization >= 0.75 ? (
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap font-medium text-rose-400">
                        {formatCurrency(stat.cost)}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap text-slate-400">
                        {formatPercent(totalAgencyCost > 0 ? stat.cost / totalAgencyCost : 0)}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={7} className="p-0 border-t-0">
                          <div className="bg-slate-950/50 p-6 border-b border-white/5">
                            <h4 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Per-Employee Breakdown ({stat.department})</h4>
                            <div className="overflow-x-auto rounded-lg border border-slate-800">
                              <table className="w-full text-sm text-left text-slate-300">
                                <thead className="text-xs text-slate-400 bg-slate-900 border-b border-slate-800">
                                  <tr>
                                    <th className="px-4 py-3 font-medium">Employee Name</th>
                                    <th className="px-4 py-3 font-medium text-right">Total Hours</th>
                                    <th className="px-4 py-3 font-medium text-right">Billable Hours</th>
                                    <th className="px-4 py-3 font-medium text-right">Utilization</th>
                                    <th className="px-4 py-3 font-medium text-right">Loaded Cost</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                  {stat.employeeDetailsList.map(emp => {
                                    const empUtil = emp.hours > 0 ? emp.billable / emp.hours : 0;
                                    return (
                                      <tr key={emp.name} className="hover:bg-slate-800/30">
                                        <td className="px-4 py-3 font-medium text-slate-200">{emp.name}</td>
                                        <td className="px-4 py-3 text-right">{emp.hours.toLocaleString()} h</td>
                                        <td className="px-4 py-3 text-right text-indigo-400">{emp.billable.toLocaleString()} h</td>
                                        <td className="px-4 py-3 text-right">
                                          <span className={empUtil >= 0.75 ? 'text-emerald-400' : 'text-slate-300'}>
                                            {formatPercent(empUtil)}
                                          </span>
                                        </td>
                                        <td className="px-4 py-3 text-right text-rose-400">{formatCurrency(emp.cost)}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {departmentStats.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500 italic">
                    No department data available for the selected period.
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
