import * as XLSX from "xlsx";
import { Project, Salary, TimesheetEntry } from "../types/models";

// Helper to read the first sheet of an Excel file into a JSON array
async function readFirstSheet(file: File, range?: number): Promise<any[]> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data);
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error(`File "${file.name}" has no readable sheets.`);
  }
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json(worksheet, { range, defval: "" });
}

export async function parseProjectPrices(file: File): Promise<Project[]> {
  const rows = await readFirstSheet(file);
  
  if (!rows || rows.length === 0) {
    throw new Error(`"${file.name}" is empty or has no data rows.`);
  }

  // Validate required headers
  const firstRow = rows[0] || {};
  const hasRefCode = "Ref Code" in firstRow || "ref code" in firstRow || Object.keys(firstRow).some(k => k.toLowerCase().includes("ref code"));
  const hasPrice = "Project Price" in firstRow || Object.keys(firstRow).some(k => k.toLowerCase().includes("price"));

  if (!hasRefCode || !hasPrice) {
    throw new Error(`"${file.name}" is not a valid Project Prices spreadsheet. Expected columns "Ref Code" and "Project Price".`);
  }

  const projects: Project[] = [];
  
  for (const row of rows) {
    const refCode = row["Ref Code"] || row["ref code"];
    if (!refCode) continue;

    projects.push({
      refCode: String(refCode).trim(),
      name: String(row["Project (Billable) Name"] || row["Project Name"] || "").trim(),
      price: parseFloat(row["Project Price"]) || 0,
      salesMonth: String(row["Sales month"] || row["Sales Month"] || "").trim(),
      category: String(row["Category"] || "").trim(),
      status: String(row["Status"] || "").trim(),
    });
  }

  if (projects.length === 0) {
    throw new Error(`"${file.name}" contains no valid project records.`);
  }
  
  return projects;
}

export async function parseSalaries(file: File): Promise<Salary[]> {
  // Try reading starting from row 2 (index 1) which is standard for salaries-2025.xlsx due to title banner
  let rows: any[] = await readFirstSheet(file, 1);

  const months = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  // Helper to check if a row contains at least 3 monthly salary columns
  const hasMonthlyColumns = (headerRow: Record<string, any>) => {
    const keys = Object.keys(headerRow);
    const monthCount = months.filter(m => 
      keys.some(k => k.trim().toLowerCase().startsWith(m.toLowerCase().substring(0, 3)))
    ).length;
    return monthCount >= 3;
  };

  const hasEmpNo = (headerRow: Record<string, any>) => {
    return Object.keys(headerRow).some(k => {
      const normalized = k.trim().toLowerCase();
      return normalized.includes("employee no") || normalized.includes("emp no") || normalized === "employee";
    });
  };

  let isValidSalariesSheet = rows.length > 0 && hasEmpNo(rows[0]) && hasMonthlyColumns(rows[0]);

  // If not valid at range 1, try standard index 0
  if (!isValidSalariesSheet) {
    rows = await readFirstSheet(file, 0);
    isValidSalariesSheet = rows.length > 0 && hasEmpNo(rows[0]) && hasMonthlyColumns(rows[0]);
  }

  // If timesheet columns are detected (e.g. user uploaded timesheet into salaries slot)
  const isActuallyTimesheet = rows.length > 0 && Object.keys(rows[0]).some(k => {
    const norm = k.toLowerCase();
    return norm.includes("type of expense") || norm.includes("task (unbillable)") || (norm.includes("hours") && !hasMonthlyColumns(rows[0]));
  });

  if (!isValidSalariesSheet || isActuallyTimesheet) {
    throw new Error(`"${file.name}" is not a valid Salaries spreadsheet. Expected columns "Employee No.", "Employee Name", and monthly columns (January...December).`);
  }

  const salaries: Salary[] = [];

  for (const row of rows) {
    const empKey = Object.keys(row).find(k => {
      const normalized = k.trim().toLowerCase();
      return normalized.includes("employee no") || normalized.includes("emp no") || normalized === "employee";
    });
    const employeeNo = empKey ? row[empKey] : null;
    if (!employeeNo) continue;

    const nameKey = Object.keys(row).find(k => k.toLowerCase().includes("employee name") || k.toLowerCase() === "name");
    const employeeName = nameKey ? String(row[nameKey]).trim() : "";

    const monthlySalaries: Record<string, number> = {};
    let totalSalaryInRow = 0;
    
    for (const month of months) {
      const monthKey = Object.keys(row).find(k => k.toLowerCase().startsWith(month.toLowerCase().substring(0, 3)));
      const salValue = monthKey ? (parseFloat(row[monthKey]) || 0) : 0;
      monthlySalaries[month] = salValue;
      totalSalaryInRow += salValue;
    }

    // Must have positive salary or be a valid row
    if (employeeName || totalSalaryInRow > 0) {
      salaries.push({
        employeeNo: String(employeeNo).trim(),
        employeeName,
        monthlySalaries,
      });
    }
  }

  if (salaries.length === 0) {
    throw new Error(`"${file.name}" contains no valid salary records.`);
  }

  return salaries;
}

export async function parseTimesheet(file: File): Promise<TimesheetEntry[]> {
  const rows = await readFirstSheet(file);
  
  if (!rows || rows.length === 0) {
    throw new Error(`"${file.name}" is empty or has no timesheet entries.`);
  }

  const firstRow = rows[0] || {};
  const hasMonth = Object.keys(firstRow).some(k => k.toLowerCase().includes("month"));
  const hasHours = Object.keys(firstRow).some(k => k.toLowerCase().includes("hour"));

  if (!hasMonth || !hasHours) {
    throw new Error(`"${file.name}" is not a valid Timesheet spreadsheet. Expected columns "Month", "Hours", and "Employee No.". `);
  }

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
      hours: parseFloat(row["Hours"]) || 0,
    });
  }

  if (entries.length === 0) {
    throw new Error(`"${file.name}" contains no valid timesheet rows.`);
  }
  
  return entries;
}
