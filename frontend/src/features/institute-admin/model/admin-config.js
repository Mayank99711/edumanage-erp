import { LayoutDashboard, Building2, Users, ShieldCheck } from "lucide-react";

export const navigation = [
  ["overview", "Overview", LayoutDashboard],
  ["branches", "Branches", Building2],
  ["employees", "Employees", Users],
  ["roles", "Roles & Permissions", ShieldCheck]
];

export const fields = {
  branches: [
    ["name", "Branch name"],
    ["code", "Branch code"],
    ["address", "Address"],
    ["city", "City"],
    ["state", "State"],
    ["postalCode", "Postal code"],
    ["phone", "Phone"],
    ["email", "Email"]
  ],
  roles: [
    ["name", "Role name"],
    ["code", "Role code"],
    ["description", "Description"]
  ],
  employees: [
    ["fullName", "Full name"],
    ["email", "Email"],
    ["employeeCode", "Employee code"],
    ["department", "Department"],
    ["designation", "Designation"],
    ["phone", "Phone"],
    ["joiningDate", "Joining date", "date"]
  ]
};

export const errorMessage = e =>
  e.response?.data?.error?.message || "Request failed. Please retry.";
