"use client";

import React, { useState, useMemo } from "react";
import { useData } from "../../context/DataContext";
import { 
  ChevronDown, 
  ChevronUp, 
  AlertCircle, 
  TrendingUp, 
  TrendingDown, 
  Briefcase, 
  Calendar, 
  Download, 
  Search,
  Info,
  X
} from "lucide-react";
import { CalculatedProject } from "../../types/engine";
import { exportToCSV } from "../../utils/csvExport";

export default function ProjectsPage() {
  const { calculatedData, isDataLoaded } = useData();
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [activeInfo, setActiveInfo] = useState<{
    title: string;
    description: string;
    formula?: string;
    example?: string;
  } | null>(null);

  const projectList = useMemo(() => {
    if (!calculatedData) return [];
    return Object.values(calculatedData.projects)
      .filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              p.refCode.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "All" || p.status.toLowerCase() === statusFilter.toLowerCase();
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => b.price - a.price);
  }, [calculatedData, searchTerm, statusFilter]);

  const handleExportCSV = () => {
    if (!calculatedData) return;
    const headers = ["Ref Code", "Project Name", "Category", "Status", "Sold Price (AED)", "Total Hours", "Loaded Cost (AED)", "Gross Profit (AED)", "Margin (%)"];
    const rows = Object.values(calculatedData.projects).map(p => [
      p.refCode,
      p.name,
      p.category,
      p.status,
      p.price,
      p.totalHours.toFixed(1),
      Math.round(p.totalCost),
      Math.round(p.profit),
      (p.margin * 100).toFixed(1) + "%"
    ]);
    exportToCSV("project-profitability-summary", [headers, ...rows]);
  };

  if (!isDataLoaded || !calculatedData) {
    return (
      <div className="text-slate-400">
        Please upload data on the dashboard first to view projects.
      </div>
    );
  }

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(val);
  
  const formatPercent = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }).format(val);

  const toggleExpand = (refCode: string) => {
    setExpandedProject(expandedProject === refCode ? null : refCode);
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">Project Profitability</h1>
          <p className="text-slate-400 mt-1 text-sm">Detailed breakdown of revenue, loaded costs, margins, and employee contribution.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="flex items-center gap-2 bg-slate-900 border border-white/10 rounded-lg px-3 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-slate-200 outline-none w-36 placeholder:text-slate-500"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center bg-slate-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-200">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="bg-transparent outline-none cursor-pointer pr-2"
            >
              <option value="All" className="bg-slate-900">All Statuses</option>
              <option value="in progress" className="bg-slate-900">In Progress</option>
              <option value="completed" className="bg-slate-900">Completed</option>
            </select>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-white/10 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {projectList.map((project: CalculatedProject) => {
          const isExpanded = expandedProject === project.refCode;
          
          return (
            <div key={project.refCode} className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden hover:border-white/10 transition-colors">
              {/* Project Header Row (Clickable) */}
              <div 
                onClick={() => toggleExpand(project.refCode)}
                className="flex flex-col md:flex-row items-start md:items-center justify-between p-6 cursor-pointer hover:bg-slate-800/30 transition-colors relative"
              >
                <div className="flex-1 mb-4 md:mb-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs font-mono font-bold bg-white/5 text-slate-300 px-2.5 py-1 rounded-md border border-white/5">
                      {project.refCode}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      project.status === 'completed' 
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-blue-500/10 text-blue-400'
                    }`}>
                      {project.status}
                    </span>
                    {project.price === 0 && (
                      <span className="flex items-center gap-1 text-xs font-medium text-amber-400 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Missing Price
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-white truncate max-w-xl" title={project.name}>
                    {project.name}
                  </h3>
                </div>

                <div className="flex items-center gap-8 text-right">
                  <div>
                    <div className="text-sm text-slate-400 flex items-center justify-end gap-1">
                      <span>Price</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveInfo({
                            title: "Contract Sold Price",
                            description: "The fixed commercial contract value agreed with the client for this project.",
                            formula: "Project Price from project-prices-2025.xlsx",
                            example: "For Meridian Website = AED 560,000.00"
                          });
                        }}
                        className="text-slate-500 hover:text-slate-300"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className={`font-medium ${project.price === 0 ? 'text-amber-400' : 'text-white'}`}>{formatCurrency(project.price)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-400 flex items-center justify-end gap-1">
                      <span>Total Cost</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveInfo({
                            title: "Total Project Loaded Cost",
                            description: "The total cost of all employee labor spent building this project, including base salary and company overhead share.",
                            formula: "Sum of (Hours on Project * (Direct Rate + Indirect Rate))",
                            example: "Sum of all developers' loaded costs across the year = AED 270,000.00"
                          });
                        }}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="font-medium text-rose-400">{formatCurrency(project.totalCost)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-400 flex items-center justify-end gap-1">
                      <span>Margin</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveInfo({
                            title: "Project Profit Margin %",
                            description: "The percentage of the project contract kept as net profit after deducting all loaded labor costs.",
                            formula: "((Price - Total Cost) / Price) * 100",
                            example: "((560,000 - 270,000) / 560,000) = 51.8% Profit Margin"
                          });
                        }}
                        className="text-slate-500 hover:text-indigo-400"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className={`font-bold text-lg flex items-center justify-end gap-2`}>
                      {project.price === 0 ? (
                        <span className="text-slate-500">N/A</span>
                      ) : (
                        <>
                          <span className={project.margin >= 0 ? 'text-emerald-400' : 'text-rose-500'}>
                            {formatPercent(project.margin)}
                          </span>
                          {project.margin >= 0 ? <TrendingUp className="w-4 h-4 text-emerald-500" /> : <TrendingDown className="w-4 h-4 text-rose-500" />}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-slate-500 ml-4">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Expanded Details: Employee & Department Contribution */}
              {isExpanded && (
                <div className="border-t border-slate-800 bg-slate-950/50 p-6 space-y-8">
                  
                  {project.contributions.length > 0 ? (
                    <>
                      {/* Department Summary */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Hours by Department</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {Object.entries(
                            project.contributions.reduce((acc, c) => {
                              const dept = c.department || "Unassigned";
                              if (!acc[dept]) acc[dept] = 0;
                              acc[dept] += c.hours;
                              return acc;
                            }, {} as Record<string, number>)
                          )
                          .sort(([, a], [, b]) => b - a)
                          .map(([dept, hours]) => (
                            <div key={dept} className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                              <div className="text-xs text-slate-400 uppercase mb-1 truncate" title={dept}>{dept}</div>
                              <div className="text-lg font-bold text-slate-200">{hours.toLocaleString()} h</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Employee Table */}
                      <div>
                        <h4 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Per-Employee Contribution</h4>
                        <div className="overflow-x-auto rounded-lg border border-slate-800">
                          <table className="w-full text-sm text-left text-slate-300">
                            <thead className="text-xs text-slate-400 bg-slate-900 border-b border-slate-800">
                              <tr>
                                <th className="px-4 py-3 font-medium">Employee</th>
                                <th className="px-4 py-3 font-medium">Department</th>
                                <th className="px-4 py-3 font-medium text-right">Hours Logged</th>
                                <th className="px-4 py-3 font-medium text-right">
                                  <span className="inline-flex items-center gap-1">
                                    Allocated Cost
                                    <button
                                      onClick={() => setActiveInfo({
                                        title: "Allocated Cost",
                                        description: "The total loaded cost the company spent on this specific employee for their hours on this project.",
                                        formula: "Hours on Project * (Direct Rate + Indirect Rate)",
                                        example: "If Ayesha worked 40 hours @ 548 AED loaded rate = AED 21,920.00"
                                      })}
                                      className="text-slate-500 hover:text-slate-300"
                                    >
                                      <Info className="w-3 h-3" />
                                    </button>
                                  </span>
                                </th>
                                <th className="px-4 py-3 font-medium text-right">
                                  <span className="inline-flex items-center gap-1">
                                    Revenue Share
                                    <button
                                      onClick={() => setActiveInfo({
                                        title: "Revenue Share",
                                        description: "The proportion of the fixed contract price assigned to this employee based on their share of project hours.",
                                        formula: "Project Price * (Employee Hours / Total Project Hours)",
                                        example: "560,000 AED * (240 hrs / 960 total hrs) = AED 140,000.00"
                                      })}
                                      className="text-slate-500 hover:text-emerald-400"
                                    >
                                      <Info className="w-3 h-3" />
                                    </button>
                                  </span>
                                </th>
                                <th className="px-4 py-3 font-medium text-right">
                                  <span className="inline-flex items-center gap-1">
                                    Profitability
                                    <button
                                      onClick={() => setActiveInfo({
                                        title: "Individual Employee Profitability",
                                        description: "Did this specific employee make the project a profit or cause a loss? Compares their revenue share to their allocated cost.",
                                        formula: "((Revenue Share - Allocated Cost) / Revenue Share) * 100",
                                        example: "((140,000 - 48,000) / 140,000) = +65.7% Profitability"
                                      })}
                                      className="text-slate-500 hover:text-indigo-400"
                                    >
                                      <Info className="w-3 h-3" />
                                    </button>
                                  </span>
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50">
                              {project.contributions
                                .sort((a, b) => b.hours - a.hours)
                                .map(c => (
                                <tr key={c.employeeNo} className="hover:bg-slate-800/30">
                                  <td className="px-4 py-3 font-medium text-slate-200 flex items-center gap-2">
                                    {c.cost === 0 && c.hours > 0 && (
                                      <div title="Missing Salary Data" className="text-amber-400">
                                        <AlertCircle className="w-4 h-4" />
                                      </div>
                                    )}
                                    {c.employeeName}
                                    <span className="text-slate-500 text-xs ml-2">({c.employeeNo})</span>
                                  </td>
                                  <td className="px-4 py-3 text-slate-400 truncate max-w-30" title={c.department}>{c.department}</td>
                                  <td className="px-4 py-3 text-right">{c.hours.toLocaleString()} h</td>
                                  <td className="px-4 py-3 text-right">
                                    {c.cost === 0 && c.hours > 0 ? (
                                      <span className="text-amber-400 font-medium">Missing Data</span>
                                    ) : (
                                      <span className="text-rose-400">{formatCurrency(c.cost)}</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-right text-emerald-400">{formatCurrency(c.revenueShare)}</td>
                                  <td className="px-4 py-3 text-right font-medium">
                                    <span className={c.profitability >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                      {formatPercent(c.profitability)}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-slate-500 italic">No hours logged against this project yet.</div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Info Dialog Modal */}
      {activeInfo && (
        <div className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm w-screen h-screen">
          <div className="bg-slate-900 border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl relative my-auto">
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
