// Simple types reflecting the structure of the 3 spreadsheets

export interface Project {
  refCode: string;
  name: string;
  price: number;
  salesMonth: string; // e.g., "January '25"
  category: string;
  status: string;
}

export interface Salary {
  employeeNo: string;
  employeeName: string;
  // A simple map of Month name (e.g., "January") to their salary that month
  monthlySalaries: Record<string, number>;
}

export interface TimesheetEntry {
  month: string;           // e.g., "January 2025"
  employeeNo: string;
  employeeName: string;
  typeOfExpense: string;   // DL or IDL
  department: string;
  designation: string;
  category: string;        // "Projects", "FC - Meetings", etc.
  refCode: string;         // Matches Project refCode if billable
  projectName: string;
  companyName: string;
  description: string;
  hours: number;
}
