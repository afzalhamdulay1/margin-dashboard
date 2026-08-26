// Types for the outputs of the Calculation Engine

export interface EngineSettings {
  overheadPerMonth: number;
  billableCategories: string[]; // e.g. ["Projects", "Enhancements", "Hosting"]
}

export interface EmployeeMonthlyStats {
  employeeNo: string;
  employeeName: string;
  month: string;
  salary: number;
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  directRate: number;
  productivity: number; // billable / total
}

export interface MonthlyRates {
  month: string;
  indirectPool: number;
  totalBillableHours: number;
  indirectRate: number;
  employeeStats: Record<string, EmployeeMonthlyStats>; // Keyed by employeeNo
}

export interface EmployeeProjectContribution {
  employeeNo: string;
  employeeName: string;
  department: string;
  hours: number;
  cost: number;
  revenueShare: number;
  profitability: number; // (revenueShare - cost) / revenueShare
}

export interface CalculatedProject {
  refCode: string;
  name: string;
  price: number;
  category: string;
  status: string;
  totalHours: number;
  totalCost: number;
  profit: number;
  margin: number; // profit / price
  contributions: EmployeeProjectContribution[];
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  overallMargin: number;
  totalHours: number;
  totalBillableHours: number;
}

export interface CalculationResult {
  monthlyRates: Record<string, MonthlyRates>; // Keyed by month
  projects: Record<string, CalculatedProject>; // Keyed by refCode
  metrics: DashboardMetrics;
}
