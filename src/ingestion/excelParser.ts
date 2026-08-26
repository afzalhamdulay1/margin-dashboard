import * as XLSX from "xlsx";
import { Project, Salary, TimesheetEntry } from "../types/models";

// Helper to read the first sheet of an Excel file into a JSON array
async function readFirstSheet(file: File): Promise<any[]> {
  const data = await file.arrayBuffer();
  // Read the workbook
  const workbook = XLSX.read(data);
  // Get the first sheet name
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  // Convert sheet to JSON array (defval: "" ensures empty cells aren't undefined)
  return XLSX.utils.sheet_to_json(worksheet, { defval: "" });
}

export async function parseProjectPrices(file: File): Promise<Project[]> {
  const rows = await readFirstSheet(file);
  
  const projects: Project[] = [];
  
  for (const row of rows) {
    // The sheet headers are roughly:
    // Ref Code | Project (Billable) Name | Project Price | Sales month | Category | Status
    const refCode = row["Ref Code"];
    if (!refCode) continue; // Skip empty rows

    projects.push({
      refCode: String(refCode).trim(),
      name: String(row["Project (Billable) Name"] || "").trim(),
      // Ensure price is a clean number
      price: parseFloat(row["Project Price"]) || 0,
      salesMonth: String(row["Sales month"] || "").trim(),
      category: String(row["Category"] || "").trim(),
      status: String(row["Status"] || "").trim(),
    });
  }
  
  return projects;
}

export async function parseSalaries(file: File): Promise<Salary[]> {
  // We need to parse from row 2 as headers, so we pass { range: 1 } (0-indexed, meaning start at row 2)
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { range: 1, defval: "" });

  const salaries: Salary[] = [];
  const months = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  for (const row of rows) {
    const employeeNo = row["Employee No."];
    if (!employeeNo) continue;

    const monthlySalaries: Record<string, number> = {};
    
    for (const month of months) {
      monthlySalaries[month] = parseFloat(row[month]) || 0;
    }

    salaries.push({
      employeeNo: String(employeeNo).trim(),
      employeeName: String(row["Employee Name"] || "").trim(),
      monthlySalaries,
    });
  }

  return salaries;
}

export async function parseTimesheet(file: File): Promise<TimesheetEntry[]> {
  const rows = await readFirstSheet(file);
  
  const entries: TimesheetEntry[] = [];
  
  for (const row of rows) {
    const month = row["Month"];
    if (!month) continue;

    entries.push({
      month: String(month).trim(),
      employeeNo: String(row["Employee No."] || "").trim(),
      employeeName: String(row["Employee Name"] || "").trim(),
      typeOfExpense: String(row["Type of Expense"] || "").trim(),
      department: String(row["Department"] || "").trim(),
      designation: String(row["Designation"] || "").trim(),
      category: String(row["Category"] || "").trim(),
      refCode: String(row["Ref Code"] || "").trim(),
      projectName: String(row["Project (Billable) / Task (Unbillable) Name"] || "").trim(),
      companyName: String(row["Company Name (Billable)/ Fixed Costs (Unbillable)"] || "").trim(),
      description: String(row["Description"] || "").trim(),
      // Hours might be string or number, parse it safely
      hours: parseFloat(row["Hours"]) || 0,
    });
  }
  
  return entries;
}
