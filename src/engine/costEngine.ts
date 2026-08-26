import { Project, Salary, TimesheetEntry } from "../types/models";
import { 
  EngineSettings, 
  CalculationResult, 
  MonthlyRates, 
  CalculatedProject,
  EmployeeMonthlyStats,
  EmployeeProjectContribution
} from "../types/engine";

export function calculateFinancials(
  projectsData: Project[],
  salariesData: Salary[],
  timesheetsData: TimesheetEntry[],
  settings: EngineSettings
): CalculationResult {
  
  // 1. Organize data by month
  // We need to know which months exist in the dataset
  const uniqueMonths = Array.from(new Set(timesheetsData.map(t => t.month)));
  
  const monthlyRates: Record<string, MonthlyRates> = {};

  // Map salaries for quick lookup: salariesMap[employeeNo][monthName] = salary
  // Note: The timesheet has "January 2025" but the salary sheet has "January"
  const salariesMap: Record<string, Record<string, number>> = {};
  for (const s of salariesData) {
    salariesMap[s.employeeNo] = s.monthlySalaries;
  }

  // 2. Calculate Monthly Rates (Direct & Indirect)
  for (const month of uniqueMonths) {
    const monthShortName = month.split(" ")[0]; // "January 2025" -> "January"
    
    // Filter timesheets for this month
    const monthEntries = timesheetsData.filter(t => t.month === month);
    
    // Group entries by employee
    const employeeStats: Record<string, EmployeeMonthlyStats> = {};
    
    // Initialize stats for all known employees in salary sheet for this month
    // (To account for support staff who log 0 hours)
    for (const s of salariesData) {
      const salary = s.monthlySalaries[monthShortName] || 0;
      employeeStats[s.employeeNo] = {
        employeeNo: s.employeeNo,
        employeeName: s.employeeName,
        month,
        salary,
        totalHours: 0,
        billableHours: 0,
        nonBillableHours: 0,
        directRate: 0,
        productivity: 0
      };
    }

    // Accumulate hours from timesheet
    for (const entry of monthEntries) {
      const isBillable = settings.billableCategories.includes(entry.category);
      const empNo = entry.employeeNo;
      
      // If employee exists in timesheet but not in salaries, initialize them with 0 salary
      if (!employeeStats[empNo]) {
        employeeStats[empNo] = {
          employeeNo: empNo,
          employeeName: entry.employeeName,
          month,
          salary: 0,
          totalHours: 0,
          billableHours: 0,
          nonBillableHours: 0,
          directRate: 0,
          productivity: 0
        };
      }

      employeeStats[empNo].totalHours += entry.hours;
      if (isBillable) {
        employeeStats[empNo].billableHours += entry.hours;
      } else {
        employeeStats[empNo].nonBillableHours += entry.hours;
      }
    }

    // Calculate Direct Rates & Build Indirect Pool
    let indirectPool = settings.overheadPerMonth;
    let totalMonthBillableHours = 0;

    for (const empNo in employeeStats) {
      const stats = employeeStats[empNo];
      
      if (stats.totalHours > 0) {
        // Active employee
        stats.directRate = stats.salary / stats.totalHours;
        stats.productivity = stats.billableHours / stats.totalHours;
        
        // Add their non-billable time value to the indirect pool
        indirectPool += (stats.nonBillableHours * stats.directRate);
      } else {
        // Support staff (0 hours logged) - full salary goes to indirect pool
        stats.directRate = 0;
        stats.productivity = 0;
        indirectPool += stats.salary;
      }

      totalMonthBillableHours += stats.billableHours;
    }

    // Calculate Indirect Rate
    const indirectRate = totalMonthBillableHours > 0 
      ? indirectPool / totalMonthBillableHours 
      : 0;

    monthlyRates[month] = {
      month,
      indirectPool,
      totalBillableHours: totalMonthBillableHours,
      indirectRate,
      employeeStats
    };
  }

  // 3. Calculate Project Profitability & Employee Contribution
  const calculatedProjects: Record<string, CalculatedProject> = {};
  
  // Initialize projects map
  for (const p of projectsData) {
    calculatedProjects[p.refCode] = {
      refCode: p.refCode,
      name: p.name,
      price: p.price,
      category: p.category,
      status: p.status,
      totalHours: 0,
      totalCost: 0,
      profit: 0,
      margin: 0,
      contributions: []
    };
  }

  // Group billable timesheet entries by project and employee
  // projectRef -> employeeNo -> { hours, cost, name, department }
  const projectEmployeeAggregations: Record<string, Record<string, { hours: number, cost: number, name: string, department: string }>> = {};

  for (const entry of timesheetsData) {
    const isBillable = settings.billableCategories.includes(entry.category);
    if (!isBillable) continue;

    const ref = entry.refCode;
    if (!calculatedProjects[ref]) continue; // Skip if it's billable but has no project record

    // Get the rates for this specific month and employee
    const monthRateData = monthlyRates[entry.month];
    if (!monthRateData) continue;
    
    const empStats = monthRateData.employeeStats[entry.employeeNo];
    if (!empStats) continue;

    // Calculate loaded cost for this specific entry
    const entryLoadedCost = entry.hours * (empStats.directRate + monthRateData.indirectRate);

    // Initialize nested aggregation objects
    if (!projectEmployeeAggregations[ref]) projectEmployeeAggregations[ref] = {};
    if (!projectEmployeeAggregations[ref][entry.employeeNo]) {
      projectEmployeeAggregations[ref][entry.employeeNo] = { hours: 0, cost: 0, name: entry.employeeName, department: entry.department };
    }

    // Accumulate
    projectEmployeeAggregations[ref][entry.employeeNo].hours += entry.hours;
    projectEmployeeAggregations[ref][entry.employeeNo].cost += entryLoadedCost;
    
    // Add to project totals
    calculatedProjects[ref].totalHours += entry.hours;
    calculatedProjects[ref].totalCost += entryLoadedCost;
  }

  // Finalize Project Math
  let dashboardRevenue = 0;
  let dashboardCost = 0;
  let dashboardHours = 0;
  let dashboardBillableHours = 0;

  for (const ref in calculatedProjects) {
    const proj = calculatedProjects[ref];
    
    proj.profit = proj.price - proj.totalCost;
    proj.margin = proj.price > 0 ? (proj.profit / proj.price) : 0;

    // Calculate individual employee contributions for this project
    const aggregations = projectEmployeeAggregations[ref] || {};
    
    for (const empNo in aggregations) {
      const agg = aggregations[empNo];
      const revenueShare = proj.totalHours > 0 
        ? proj.price * (agg.hours / proj.totalHours)
        : 0;
        
      const profitability = revenueShare > 0 
        ? (revenueShare - agg.cost) / revenueShare
        : 0;

      proj.contributions.push({
        employeeNo: empNo,
        employeeName: agg.name,
        department: agg.department,
        hours: agg.hours,
        cost: agg.cost,
        revenueShare,
        profitability
      });
    }

    // Global dashboard metrics
    dashboardRevenue += proj.price;
    dashboardCost += proj.totalCost;
  }

  // Global Hours metrics
  for (const month in monthlyRates) {
    const rates = monthlyRates[month];
    dashboardBillableHours += rates.totalBillableHours;
    for (const emp in rates.employeeStats) {
      dashboardHours += rates.employeeStats[emp].totalHours;
    }
  }

  const netProfit = dashboardRevenue - dashboardCost;
  const overallMargin = dashboardRevenue > 0 ? (netProfit / dashboardRevenue) : 0;

  return {
    monthlyRates,
    projects: calculatedProjects,
    metrics: {
      totalRevenue: dashboardRevenue,
      totalCost: dashboardCost,
      netProfit,
      overallMargin,
      totalHours: dashboardHours,
      totalBillableHours: dashboardBillableHours
    }
  };
}
