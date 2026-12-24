import type {
  ClientActivityLogRecord,
  ClientBillRecord,
  ClientContractRecord,
  ClientPaymentRecord,
  ClientRecord,
  ClientRenewalRecord,
  PaymentScheduleStageRecord,
} from "@/features/clients/types/client.types";
import type { ClientLifecycleRecord } from "@/features/clients/types/lifecycle.types";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import type {
  DeletedLeadRecord,
  LeadCallRecord,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadStatus,
  LeadTimelineEvent,
} from "@/features/leads/types/lead.types";
import type {
  OpportunityProposalRecord,
  PipelineOpportunityOverride,
  PipelineStageTransitionEvent,
  PipelineWorkspaceStore,
  SalesPipelineStage,
} from "@/features/sales-pipeline/types/pipeline.types";
import type { Quotation } from "@/types";
import type {
  ApprovalRequestRecord,
  CrmActivityLogRecord,
  CrmStoredNotification,
  CrmSystemSettings,
  CrmUserAccount,
  DepartmentMeetingRecord,
  DepartmentRecord,
  FieldVisitOutcome,
  FieldVisitRecord,
  FieldVisitStatus,
} from "@/types/v3";

const BASE_NOW = "2026-12-24T09:00:00Z";

export const SEED_DEPARTMENTS: readonly DepartmentRecord[] = [
  {
    id: "dept-admin",
    code: "DEPT-ADM",
    name: "Administration",
    description: "System governance, security, permissions, and workspace settings.",
    managerEmployeeId: "emp-1",
    isMeetingDepartment: false,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-sales",
    code: "DEPT-SLS",
    name: "Sales Management",
    description: "Lead distribution, target governance, pipeline approvals, and revenue ops.",
    managerEmployeeId: "emp-2",
    isMeetingDepartment: false,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-leadgen",
    code: "DEPT-LGD",
    name: "Lead Generation",
    description: "Territory prospecting, Location Explorer discovery, and lead submission.",
    managerEmployeeId: "emp-2",
    isMeetingDepartment: false,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-telecalling",
    code: "DEPT-TEL",
    name: "Telecalling",
    description: "Outbound calling, follow-ups, qualification, and meeting scheduling.",
    managerEmployeeId: "emp-3",
    isMeetingDepartment: false,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-field",
    code: "DEPT-FLD",
    name: "Field Operations",
    description: "On-site business visits, requirement gathering, and field verification.",
    managerEmployeeId: "emp-3",
    isMeetingDepartment: false,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-digital-marketing",
    code: "DEPT-DM",
    name: "Digital Marketing",
    description: "SEO, Meta/Google Ads, social media growth, and lead-gen campaigns.",
    managerEmployeeId: "emp-2",
    isMeetingDepartment: true,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-web-dev",
    code: "DEPT-WEB",
    name: "Website Development",
    description: "Corporate websites, e-commerce storefronts, and web portals.",
    managerEmployeeId: "emp-2",
    isMeetingDepartment: true,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-mobile-dev",
    code: "DEPT-MOB",
    name: "Mobile App Development",
    description: "Android & iOS mobile applications and customer ordering apps.",
    managerEmployeeId: "emp-3",
    isMeetingDepartment: true,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-software-dev",
    code: "DEPT-SWD",
    name: "Software Development",
    description: "Custom enterprise ERP, automation, and integration engineering.",
    managerEmployeeId: "emp-2",
    isMeetingDepartment: true,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-crm-dev",
    code: "DEPT-CRM",
    name: "CRM Development",
    description: "Multi-branch CRM customization, workflow setup, and onboarding.",
    managerEmployeeId: "emp-2",
    isMeetingDepartment: true,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
  {
    id: "dept-billing-dev",
    code: "DEPT-BIL",
    name: "Billing Software",
    description: "POS, GST invoicing, inventory, and retail billing deployments.",
    managerEmployeeId: "emp-3",
    isMeetingDepartment: true,
    active: true,
    createdAt: "2024-01-10T09:00:00Z",
    updatedAt: BASE_NOW,
  },
];

interface SeedStaffSpec {
  readonly id: string;
  readonly empCode: string;
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly password: string;
  readonly phone: string;
  readonly role: CrmUserAccount["role"];
  readonly deptId: string;
  readonly designation: EmployeeRecord["designation"];
  readonly departmentName: EmployeeRecord["department"];
  readonly initials: string;
  readonly isDemo?: boolean;
  readonly targets: { leads: number; calls: number; conv: number; mtg: number };
}

const STAFF_SPECS: readonly SeedStaffSpec[] = [
  // 2 Admins
  { id: "emp-1", empCode: "EMP-1001", name: "Vikramaditya Rao", username: "admin", email: "admin@codeblaza.in", password: "Admin@123", phone: "+91 98400 10001", role: "ADMIN", deptId: "dept-admin", designation: "Sales Manager", departmentName: "Enterprise Sales", initials: "VR", isDemo: true, targets: { leads: 10, calls: 15, conv: 4, mtg: 4 } },
  { id: "emp-20", empCode: "EMP-1020", name: "Meenakshi Sundaram", username: "admin2", email: "admin2@codeblaza.in", password: "Admin@123", phone: "+91 98400 10020", role: "ADMIN", deptId: "dept-admin", designation: "Sales Manager", departmentName: "Enterprise Sales", initials: "MS", targets: { leads: 10, calls: 15, conv: 3, mtg: 3 } },
  // 2 Sales Managers
  { id: "emp-2", empCode: "EMP-1002", name: "Aarav Mehta", username: "manager1", email: "manager1@codeblaza.in", password: "Manager@123", phone: "+91 98451 20410", role: "SALES_MANAGER", deptId: "dept-sales", designation: "Sales Manager", departmentName: "Enterprise Sales", initials: "AM", isDemo: true, targets: { leads: 20, calls: 30, conv: 8, mtg: 8 } },
  { id: "emp-3", empCode: "EMP-1003", name: "Priya Nair", username: "manager2", email: "manager2@codeblaza.in", password: "Manager@123", phone: "+91 98470 33192", role: "SALES_MANAGER", deptId: "dept-sales", designation: "Sales Manager", departmentName: "Regional Accounts", initials: "PN", targets: { leads: 18, calls: 28, conv: 7, mtg: 7 } },
  // 5 Lead Generators (Arun, Kumar, Sasi, Praveen, Raj)
  { id: "emp-4", empCode: "EMP-1004", name: "Arun Kumar", username: "lead01", email: "lead01@codeblaza.in", password: "Lead@123", phone: "+91 98422 11004", role: "LEAD_GENERATOR", deptId: "dept-leadgen", designation: "Inside Sales SDR", departmentName: "Inside Sales", initials: "AK", isDemo: true, targets: { leads: 25, calls: 15, conv: 2, mtg: 2 } },
  { id: "emp-5", empCode: "EMP-1005", name: "Kumaravel S", username: "lead02", email: "kumar@codeblaza.in", password: "Lead@123", phone: "+91 98422 11005", role: "LEAD_GENERATOR", deptId: "dept-leadgen", designation: "Inside Sales SDR", departmentName: "Inside Sales", initials: "KS", targets: { leads: 22, calls: 12, conv: 2, mtg: 2 } },
  { id: "emp-6", empCode: "EMP-1006", name: "Sasikumar R", username: "lead03", email: "sasi@codeblaza.in", password: "Lead@123", phone: "+91 98422 11006", role: "LEAD_GENERATOR", deptId: "dept-leadgen", designation: "Inside Sales SDR", departmentName: "Inside Sales", initials: "SR", targets: { leads: 20, calls: 12, conv: 2, mtg: 2 } },
  { id: "emp-7", empCode: "EMP-1007", name: "Praveen Raj", username: "lead04", email: "praveen@codeblaza.in", password: "Lead@123", phone: "+91 98422 11007", role: "LEAD_GENERATOR", deptId: "dept-leadgen", designation: "Inside Sales SDR", departmentName: "Inside Sales", initials: "PR", targets: { leads: 20, calls: 10, conv: 2, mtg: 2 } },
  { id: "emp-8", empCode: "EMP-1008", name: "Rajeshwari M", username: "lead05", email: "raj@codeblaza.in", password: "Lead@123", phone: "+91 98422 11008", role: "LEAD_GENERATOR", deptId: "dept-leadgen", designation: "Inside Sales SDR", departmentName: "Inside Sales", initials: "RM", targets: { leads: 20, calls: 10, conv: 2, mtg: 2 } },
  // 5 Telecallers (Karthik, Vijay, Sanjay, Prakash, Manoj)
  { id: "emp-9", empCode: "EMP-1009", name: "Karthik Subramanian", username: "telecaller01", email: "telecaller01@codeblaza.in", password: "Tele@123", phone: "+91 98401 77421", role: "TELECALLER", deptId: "dept-telecalling", designation: "Senior Executive", departmentName: "Regional Accounts", initials: "KS", isDemo: true, targets: { leads: 15, calls: 35, conv: 5, mtg: 6 } },
  { id: "emp-10", empCode: "EMP-1010", name: "Vijay Anand", username: "telecaller02", email: "vijay@codeblaza.in", password: "Tele@123", phone: "+91 98401 77422", role: "TELECALLER", deptId: "dept-telecalling", designation: "Account Executive", departmentName: "Regional Accounts", initials: "VA", targets: { leads: 14, calls: 32, conv: 4, mtg: 5 } },
  { id: "emp-11", empCode: "EMP-1011", name: "Sanjay Krishnan", username: "telecaller03", email: "sanjay@codeblaza.in", password: "Tele@123", phone: "+91 98401 77423", role: "TELECALLER", deptId: "dept-telecalling", designation: "Account Executive", departmentName: "Channel Partnerships", initials: "SK", targets: { leads: 14, calls: 30, conv: 4, mtg: 5 } },
  { id: "emp-12", empCode: "EMP-1012", name: "Prakash Babu", username: "telecaller04", email: "prakash@codeblaza.in", password: "Tele@123", phone: "+91 98401 77424", role: "TELECALLER", deptId: "dept-telecalling", designation: "Account Executive", departmentName: "Regional Accounts", initials: "PB", targets: { leads: 12, calls: 28, conv: 3, mtg: 4 } },
  { id: "emp-13", empCode: "EMP-1013", name: "Manoj Tiwari", username: "telecaller05", email: "manoj@codeblaza.in", password: "Tele@123", phone: "+91 98401 77425", role: "TELECALLER", deptId: "dept-telecalling", designation: "Account Executive", departmentName: "Enterprise Sales", initials: "MT", targets: { leads: 12, calls: 28, conv: 3, mtg: 4 } },
  // 5 Field Executives (Ajay, Naveen, Dinesh, Hari, Surya)
  { id: "emp-15", empCode: "EMP-1015", name: "Ajay Devgan", username: "field01", email: "field01@codeblaza.in", password: "Field@123", phone: "+91 98940 81201", role: "FIELD_EXECUTIVE", deptId: "dept-field", designation: "Field Specialist", departmentName: "Field Operations", initials: "AD", isDemo: true, targets: { leads: 10, calls: 15, conv: 3, mtg: 12 } },
  { id: "emp-16", empCode: "EMP-1016", name: "Naveen Kumar", username: "field02", email: "naveen@codeblaza.in", password: "Field@123", phone: "+91 98940 81202", role: "FIELD_EXECUTIVE", deptId: "dept-field", designation: "Territory Rep", departmentName: "Field Operations", initials: "NK", targets: { leads: 10, calls: 15, conv: 3, mtg: 10 } },
  { id: "emp-17", empCode: "EMP-1017", name: "Dinesh Karthick", username: "field03", email: "dinesh@codeblaza.in", password: "Field@123", phone: "+91 98940 81203", role: "FIELD_EXECUTIVE", deptId: "dept-field", designation: "Territory Rep", departmentName: "Field Operations", initials: "DK", targets: { leads: 10, calls: 12, conv: 2, mtg: 10 } },
  { id: "emp-18", empCode: "EMP-1018", name: "Harihara Sudan", username: "field04", email: "hari@codeblaza.in", password: "Field@123", phone: "+91 98940 81204", role: "FIELD_EXECUTIVE", deptId: "dept-field", designation: "Field Specialist", departmentName: "Field Operations", initials: "HS", targets: { leads: 10, calls: 12, conv: 2, mtg: 10 } },
  { id: "emp-19", empCode: "EMP-1019", name: "Surya Prakash", username: "field05", email: "surya@codeblaza.in", password: "Field@123", phone: "+91 98940 81205", role: "FIELD_EXECUTIVE", deptId: "dept-field", designation: "Territory Rep", departmentName: "Field Operations", initials: "SP", targets: { leads: 10, calls: 12, conv: 2, mtg: 10 } },
  // 5 Digital Marketing Department Employees
  { id: "emp-21", empCode: "EMP-1021", name: "Arun Prasad (DM)", username: "dm01", email: "dm01@codeblaza.in", password: "Dev@123", phone: "+91 98430 31001", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-digital-marketing", designation: "Account Executive", departmentName: "Channel Partnerships", initials: "AP", targets: { leads: 5, calls: 5, conv: 2, mtg: 12 } },
  { id: "emp-22", empCode: "EMP-1022", name: "Divya Bharathi (DM)", username: "dm02", email: "dm02@codeblaza.in", password: "Dev@123", phone: "+91 98430 31002", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-digital-marketing", designation: "Senior Executive", departmentName: "Channel Partnerships", initials: "DB", targets: { leads: 5, calls: 5, conv: 2, mtg: 12 } },
  { id: "emp-23", empCode: "EMP-1023", name: "Keerthana V (DM)", username: "dm03", email: "dm03@codeblaza.in", password: "Dev@123", phone: "+91 98430 31003", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-digital-marketing", designation: "Account Executive", departmentName: "Channel Partnerships", initials: "KV", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-24", empCode: "EMP-1024", name: "Nithish Kumar (DM)", username: "dm04", email: "dm04@codeblaza.in", password: "Dev@123", phone: "+91 98430 31004", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-digital-marketing", designation: "Account Executive", departmentName: "Channel Partnerships", initials: "NK", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-25", empCode: "EMP-1025", name: "Shalini R (DM)", username: "dm05", email: "dm05@codeblaza.in", password: "Dev@123", phone: "+91 98430 31005", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-digital-marketing", designation: "Account Executive", departmentName: "Channel Partnerships", initials: "SR", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  // 5 Development Employees (Website / Mobile / Software Dev)
  { id: "emp-26", empCode: "EMP-1026", name: "Gokulakrishnan (Dev)", username: "developer01", email: "developer01@codeblaza.in", password: "Dev@123", phone: "+91 98430 32001", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-web-dev", designation: "Senior Executive", departmentName: "Enterprise Sales", initials: "GK", isDemo: true, targets: { leads: 5, calls: 5, conv: 2, mtg: 12 } },
  { id: "emp-27", empCode: "EMP-1027", name: "Madhan Kumar (Web)", username: "developer02", email: "developer02@codeblaza.in", password: "Dev@123", phone: "+91 98430 32002", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-web-dev", designation: "Account Executive", departmentName: "Enterprise Sales", initials: "MK", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-28", empCode: "EMP-1028", name: "Vignesh S (Mobile)", username: "developer03", email: "developer03@codeblaza.in", password: "Dev@123", phone: "+91 98430 32003", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-mobile-dev", designation: "Account Executive", departmentName: "Enterprise Sales", initials: "VS", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-29", empCode: "EMP-1029", name: "Ashwin Raj (Mobile)", username: "developer04", email: "developer04@codeblaza.in", password: "Dev@123", phone: "+91 98430 32004", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-mobile-dev", designation: "Account Executive", departmentName: "Enterprise Sales", initials: "AR", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-30", empCode: "EMP-1030", name: "Deepan M (Software)", username: "developer05", email: "developer05@codeblaza.in", password: "Dev@123", phone: "+91 98430 32005", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-software-dev", designation: "Senior Executive", departmentName: "Enterprise Sales", initials: "DM", targets: { leads: 5, calls: 5, conv: 2, mtg: 12 } },
  // 5 Employees in CRM Development & Billing Software Departments
  { id: "emp-31", empCode: "EMP-1031", name: "Saravanan P (CRM)", username: "crmdev01", email: "crmdev01@codeblaza.in", password: "Dev@123", phone: "+91 98430 33001", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-crm-dev", designation: "Senior Executive", departmentName: "Enterprise Sales", initials: "SP", targets: { leads: 5, calls: 5, conv: 2, mtg: 12 } },
  { id: "emp-32", empCode: "EMP-1032", name: "Bala Murugan (CRM)", username: "crmdev02", email: "crmdev02@codeblaza.in", password: "Dev@123", phone: "+91 98430 33002", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-crm-dev", designation: "Account Executive", departmentName: "Enterprise Sales", initials: "BM", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-33", empCode: "EMP-1033", name: "Harini K (Software)", username: "swdev02", email: "swdev02@codeblaza.in", password: "Dev@123", phone: "+91 98430 33003", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-software-dev", designation: "Account Executive", departmentName: "Enterprise Sales", initials: "HK", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
  { id: "emp-34", empCode: "EMP-1034", name: "Prabhu R (Billing)", username: "billdev01", email: "billdev01@codeblaza.in", password: "Dev@123", phone: "+91 98430 33004", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-billing-dev", designation: "Senior Executive", departmentName: "Regional Accounts", initials: "PR", targets: { leads: 5, calls: 5, conv: 2, mtg: 12 } },
  { id: "emp-35", empCode: "EMP-1035", name: "Sathish Kumar (Billing)", username: "billdev02", email: "billdev02@codeblaza.in", password: "Dev@123", phone: "+91 98430 33005", role: "DEPARTMENT_EMPLOYEE", deptId: "dept-billing-dev", designation: "Account Executive", departmentName: "Regional Accounts", initials: "SK", targets: { leads: 5, calls: 5, conv: 2, mtg: 10 } },
];

export const SEED_USERS: readonly CrmUserAccount[] = STAFF_SPECS.map((s, idx) => ({
  id: `usr-${idx + 1}`,
  employeeId: s.id,
  username: s.username,
  email: s.email,
  demoPassword: s.password,
  fullName: s.name,
  role: s.role,
  departmentId: s.deptId,
  status: "ACTIVE",
  initials: s.initials,
  isDemoAccount: s.isDemo,
  createdAt: "2024-06-01T09:00:00Z",
  updatedAt: BASE_NOW,
}));

export const SEED_EMPLOYEES: readonly EmployeeRecord[] = STAFF_SPECS.map((s) => ({
  id: s.id,
  employeeCode: s.empCode,
  name: s.name,
  email: s.email,
  phone: s.phone,
  designation: s.designation,
  department: s.departmentName,
  joiningDate: "2024-06-01",
  status: "ACTIVE",
  initials: s.initials,
  monthlyLeadTarget: s.targets.leads,
  monthlyCallTarget: s.targets.calls,
  monthlyConversionTarget: s.targets.conv,
  monthlyMeetingTarget: s.targets.mtg,
  createdAt: "2024-06-01T09:00:00Z",
  updatedAt: BASE_NOW,
}));

const BUSINESS_TEMPLATES: ReadonlyArray<{
  readonly businessName: string;
  readonly category: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly district: string;
  readonly town: string;
  readonly area: string;
  readonly pincode: string;
  readonly service: string;
  readonly status: LeadStatus;
  readonly priority: LeadRecord["priority"];
  readonly source: LeadRecord["source"];
  readonly dealInr: number;
}> = [
  { businessName: "Sri Lakshmi Textiles", category: "Textile Shops", contactPerson: "Raghavendra Rao", phone: "+91 98450 11234", district: "Coimbatore", town: "Coimbatore", area: "RS Puram", pincode: "641002", service: "Billing Software", status: "CONVERTED", priority: "High", source: "LOCATION_EXPLORER", dealInr: 145000 },
  { businessName: "Annapoorna Grand Hotel", category: "Hotels & Restaurants", contactPerson: "Senthil Nathan", phone: "+91 98422 22345", district: "Coimbatore", town: "Coimbatore", area: "Gandhipuram", pincode: "641012", service: "CRM Software", status: "CONVERTED", priority: "Urgent", source: "Google Maps", dealInr: 185000 },
  { businessName: "Kovai Super Mart", category: "Supermarkets", contactPerson: "Muthuvel Pandian", phone: "+91 98940 33456", district: "Coimbatore", town: "Coimbatore", area: "Peelamedu", pincode: "641004", service: "Billing Software", status: "CONVERTED", priority: "High", source: "LOCATION_EXPLORER", dealInr: 120000 },
  { businessName: "Apollo Care Pharmacy", category: "Medical Shops", contactPerson: "Dr. Nandini Iyer", phone: "+91 98401 44567", district: "Chennai", town: "Chennai", area: "Adyar", pincode: "600020", service: "Custom Software", status: "CONVERTED", priority: "High", source: "Website", dealInr: 210000 },
  { businessName: "Madurai Meenakshi Silks", category: "Textile Shops", contactPerson: "Sundarapandian K", phone: "+91 98421 55678", district: "Madurai", town: "Madurai", area: "West Masi Street", pincode: "625001", service: "CRM Software", status: "CONVERTED", priority: "Medium", source: "Referral", dealInr: 95000 },
  { businessName: "Kaveri Multi-Speciality Hospital", category: "Hospitals", contactPerson: "Dr. Aravind Swamy", phone: "+91 98424 66789", district: "Tiruchirappalli", town: "Tiruchirappalli", area: "Thillai Nagar", pincode: "620018", service: "Custom Software", status: "CONVERTED", priority: "Urgent", source: "Referral", dealInr: 320000 },
  { businessName: "Bharath Vidya Mandir", category: "Schools & Colleges", contactPerson: "Prof. Balasubramanian", phone: "+91 98410 77890", district: "Chennai", town: "Chennai", area: "George Town", pincode: "600001", service: "Mobile Application", status: "CONVERTED", priority: "High", source: "Website", dealInr: 175000 },
  { businessName: "Sakthi Auto Spares & Motors", category: "Automobile Shops", contactPerson: "Ganesh Moorthy", phone: "+91 98430 88901", district: "Salem", town: "Salem", area: "Five Roads", pincode: "636004", service: "Billing Software", status: "MEETING_SCHEDULED", priority: "High", source: "LOCATION_EXPLORER", dealInr: 110000 },
  { businessName: "Lotus Bridal & Beauty Studio", category: "Beauty Parlours", contactPerson: "Kavitha Sri", phone: "+91 98455 99012", district: "Bengaluru Urban", town: "Bengaluru", area: "Indiranagar", pincode: "560038", service: "Digital Marketing", status: "MEETING_SCHEDULED", priority: "Medium", source: "Instagram", dealInr: 85000 },
  { businessName: "Vasanth Electronics Hub", category: "Electronics Shops", contactPerson: "Vasanthakumar R", phone: "+91 98409 10123", district: "Chennai", town: "Chennai", area: "T Nagar", pincode: "600017", service: "CRM Software", status: "INTERESTED", priority: "High", source: "Google Maps", dealInr: 160000 },
  { businessName: "GreenLeaf Organic Mart", category: "Supermarkets", contactPerson: "Deepak Chawla", phone: "+91 98490 21234", district: "Hyderabad", town: "Hyderabad", area: "Madhapur", pincode: "500081", service: "Website Development", status: "INTERESTED", priority: "Medium", source: "Website", dealInr: 90000 },
  { businessName: "Royal Spice Kitchen", category: "Hotels & Restaurants", contactPerson: "Imran Siddiqui", phone: "+91 98471 32345", district: "Ernakulam", town: "Kochi", area: "Edappally", pincode: "682024", service: "Billing Software", status: "FOLLOW_UP", priority: "High", source: "LOCATION_EXPLORER", dealInr: 115000 },
  { businessName: "Nila Medical & Surgicals", category: "Medical Shops", contactPerson: "Selvamani T", phone: "+91 98427 43456", district: "Erode", town: "Erode", area: "Perundurai Road", pincode: "638011", service: "Billing Software", status: "FOLLOW_UP", priority: "Medium", source: "Manual Collection", dealInr: 75000 },
  { businessName: "Kongu Engineering Works", category: "Other Businesses", contactPerson: "Palanisamy G", phone: "+91 98429 54567", district: "Tiruppur", town: "Tiruppur", area: "Avinashi Road", pincode: "641602", service: "Custom Software", status: "IN_PROGRESS", priority: "High", source: "Business Directory", dealInr: 220000 },
  { businessName: "Sunrise Public Academy", category: "Schools & Colleges", contactPerson: "Revathi Menon", phone: "+91 98472 65678", district: "Ernakulam", town: "Kochi", area: "Willingdon Island", pincode: "682003", service: "CRM Software", status: "IN_PROGRESS", priority: "Medium", source: "Website", dealInr: 130000 },
  { businessName: "Deccan Motors & Service", category: "Automobile Shops", contactPerson: "Ramesh Kulkarni", phone: "+91 98220 76789", district: "Pune", town: "Pimpri-Chinchwad", area: "Bhosari MIDC", pincode: "411026", service: "CRM Software", status: "ASSIGNED", priority: "High", source: "Google Maps", dealInr: 150000 },
  { businessName: "Shree Ganesh Textiles", category: "Textile Shops", contactPerson: "Maheshwari Devi", phone: "+91 98250 87890", district: "Surat", town: "Surat", area: "Varachha", pincode: "395006", service: "Billing Software", status: "ASSIGNED", priority: "Low", source: "LOCATION_EXPLORER", dealInr: 65000 },
  { businessName: "Apex Digital Solutions", category: "Electronics Shops", contactPerson: "Siddharth Jain", phone: "+91 98290 98901", district: "Jaipur", town: "Jaipur", area: "MI Road", pincode: "302001", service: "Website Development", status: "NEW", priority: "Medium", source: "Website", dealInr: 95000 },
  { businessName: "Metro Care Diagnostics", category: "Hospitals", contactPerson: "Dr. Farhan Ali", phone: "+91 98110 19012", district: "New Delhi", town: "New Delhi", area: "Connaught Place", pincode: "110001", service: "Mobile Application", status: "NEW", priority: "Urgent", source: "LOCATION_EXPLORER", dealInr: 260000 },
  { businessName: "Golden Glamour Salon", category: "Beauty Parlours", contactPerson: "Neha Sharma", phone: "+91 98201 20123", district: "Mumbai", town: "Mumbai", area: "Fort", pincode: "400001", service: "Digital Marketing", status: "NEW", priority: "Low", source: "Instagram", dealInr: 55000 },
  { businessName: "Heritage Books & Stationery", category: "Other Businesses", contactPerson: "Subhash Chatterjee", phone: "+91 98301 31234", district: "Kolkata", town: "Kolkata", area: "BBD Bagh", pincode: "700001", service: "Billing Software", status: "IN_FUTURE", priority: "Low", source: "Manual Collection", dealInr: 60000 },
  { businessName: "Navrang Hardware & Paints", category: "Other Businesses", contactPerson: "Harish Patel", phone: "+91 98240 42345", district: "Ahmedabad", town: "Ahmedabad", area: "Naroda GIDC", pincode: "382330", service: "Billing Software", status: "NOT_INTERESTED", priority: "Low", source: "Business Directory", dealInr: 70000 },
  { businessName: "Malwa Agro Traders", category: "Other Businesses", contactPerson: "Vikram Chouhan", phone: "+91 98260 53456", district: "Indore", town: "Indore", area: "Vijay Nagar", pincode: "452010", service: "CRM Software", status: "LOST", priority: "Medium", source: "Referral", dealInr: 110000 },
  { businessName: "Test Unreachable Shop", category: "Electronics Shops", contactPerson: "Unknown Contact", phone: "+91 90000 00024", district: "Coimbatore", town: "Coimbatore", area: "Town Hall", pincode: "641001", service: "Billing Software", status: "WRONG_NUMBER", priority: "Low", source: "Manual Collection", dealInr: 45000 },
];

const LEAD_GEN_IDS = ["emp-4", "emp-5", "emp-6", "emp-7", "emp-8"] as const;
const FOLLOWUP_IDS = ["emp-9", "emp-10", "emp-11", "emp-12", "emp-13"] as const;
const FIELD_IDS = ["emp-15", "emp-16", "emp-17", "emp-18", "emp-19"] as const;

export const SEED_LEADS: readonly LeadRecord[] = BUSINESS_TEMPLATES.map((tpl, idx) => {
  const id = `LD-${1001 + idx}`;
  const creatorId = LEAD_GEN_IDS[idx % LEAD_GEN_IDS.length]!;
  const isUnassignedNew = tpl.status === "NEW";
  const followUpId = isUnassignedNew ? undefined : FOLLOWUP_IDS[idx % FOLLOWUP_IDS.length]!;
  const fieldId = idx % 2 === 0 && !isUnassignedNew ? FIELD_IDS[idx % FIELD_IDS.length]! : undefined;
  const day = String((idx % 22) + 1).padStart(2, "0");
  const createdAt = `2026-12-${day}T09:30:00Z`;
  const updatedAt = `2026-12-23T15:00:00Z`;

  return {
    id,
    businessName: tpl.businessName,
    businessCategory: tpl.category,
    contactPerson: tpl.contactPerson,
    phone: tpl.phone,
    district: tpl.district,
    town: tpl.town,
    area: tpl.area,
    pincode: tpl.pincode,
    fullAddress: `${10 + idx} Main Road, ${tpl.area}, ${tpl.town} ${tpl.pincode}`,
    source: tpl.source,
    requiredService: tpl.service,
    priority: tpl.priority,
    description: `${tpl.service} inquiry for ${tpl.businessName} (${tpl.area}).`,
    status: tpl.status,
    assignedEmployeeId: followUpId,
    createdBy: creatorId,
    assignedBy: isUnassignedNew ? undefined : "emp-2",
    assignedTo: followUpId,
    followUpOwnerId: followUpId,
    fieldExecutiveId: fieldId,
    supportingEmployeeIds: fieldId ? [creatorId, fieldId] : [creatorId],
    assignmentHistory: isUnassignedNew
      ? []
      : [
          {
            id: `ASG-${2001 + idx}`,
            leadId: id,
            newAssigneeId: followUpId!,
            assignedById: "emp-2",
            assignedByName: "Aarav Mehta",
            roleType: "PRIMARY",
            reason: "Initial territory & executive assignment",
            timestamp: createdAt,
          },
        ],
    nextFollowUpAt: tpl.status === "FOLLOW_UP" ? "2026-12-26T11:30:00" : undefined,
    nextMeetingAt: tpl.status === "MEETING_SCHEDULED" ? "2026-12-27T15:00:00" : undefined,
    futureContactDate: tpl.status === "IN_FUTURE" ? "2027-02-15" : undefined,
    futurePeriodLabel: tpl.status === "IN_FUTURE" ? "Next Quarter (Feb 2027)" : undefined,
    lastActivityAt: updatedAt,
    createdAt,
    updatedAt,
  };
});

export const SEED_DELETED_LEADS: readonly DeletedLeadRecord[] = [
  {
    id: "DEL-1",
    lead: {
      id: "LD-1091",
      businessName: "Archived Sample Hardware",
      businessCategory: "Other Businesses",
      contactPerson: "Suresh Babu",
      phone: "+91 98400 99991",
      district: "Coimbatore",
      town: "Coimbatore",
      area: "Town Hall",
      source: "Manual Collection",
      requiredService: "Billing Software",
      priority: "Low",
      status: "NEW",
      createdBy: "emp-4",
      lastActivityAt: "2026-12-21T10:00:00Z",
      createdAt: "2026-12-20T10:00:00Z",
      updatedAt: "2026-12-21T10:00:00Z",
    },
    calls: [],
    followUps: [],
    meetings: [],
    timeline: [],
    deletedAt: "2026-12-22T10:00:00Z",
    expiresAt: "2026-12-29T10:00:00Z",
    deletedByName: "Vikramaditya Rao",
    previousStatus: "NEW",
  },
];

export const SEED_CALLS: readonly LeadCallRecord[] = SEED_LEADS.map((lead, idx) => ({
  id: `CALL-${501 + idx}`,
  leadId: lead.id,
  calledAt: `2026-12-${String((idx % 20) + 2).padStart(2, "0")}T11:${String((idx * 7) % 50).padStart(2, "0")}:00`,
  employeeId: lead.followUpOwnerId ?? "emp-9",
  outcome: lead.status,
  previousStatus: "NEW",
  durationMinutes: lead.status === "WRONG_NUMBER" ? 1 : 4 + (idx % 12),
  notes: `Outbound call to ${lead.contactPerson} regarding ${lead.requiredService}. Outcome: ${lead.status}.`,
  createdAt: lead.createdAt,
}));

export const SEED_FOLLOW_UPS: readonly LeadFollowUpRecord[] = SEED_LEADS.slice(0, 22).map((lead, idx) => {
  const isCompleted = idx < 8;
  const isCancelled = idx === 21;
  const dateDay = idx < 4 ? "2026-12-20" : idx < 10 ? "2026-12-24" : "2026-12-28";
  return {
    id: `FU-${301 + idx}`,
    leadId: lead.id,
    employeeId: lead.followUpOwnerId ?? "emp-9",
    sourceCallId: `CALL-${501 + idx}`,
    title: `Follow-up: ${lead.businessName} (${lead.requiredService})`,
    followUpDate: dateDay,
    followUpTime: `${String(10 + (idx % 7)).padStart(2, "0")}:30`,
    status: isCancelled ? "CANCELLED" : isCompleted ? "COMPLETED" : "PENDING",
    priority: idx % 3 === 0 ? "HIGH" : idx % 2 === 0 ? "MEDIUM" : "LOW",
    notes: `Discuss pricing & implementation timeline for ${lead.businessName}.`,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
});

export const SEED_MEETINGS: readonly LeadMeetingRecord[] = SEED_LEADS.slice(0, 20).map((lead, idx) => ({
  id: `MTG-${401 + idx}`,
  leadId: lead.id,
  employeeId: lead.followUpOwnerId ?? "emp-9",
  sourceCallId: `CALL-${501 + idx}`,
  title: `Product Demo — ${lead.businessName}`,
  meetingDate: idx < 6 ? "2026-12-24" : "2026-12-28",
  meetingTime: `${String(10 + (idx % 6)).padStart(2, "0")}:00`,
  meetingMode: idx % 2 === 0 ? "IN_PERSON" : "ONLINE",
  location: idx % 2 === 0 ? lead.fullAddress ?? lead.area : "Google Meet",
  status: idx < 8 ? "COMPLETED" : idx === 19 ? "CANCELLED" : "SCHEDULED",
  notes: `Demo of ${lead.requiredService} modules.`,
  createdAt: lead.createdAt,
  updatedAt: lead.updatedAt,
}));

const VISIT_STATUS_SEQ: readonly FieldVisitStatus[] = [
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "IN_PROGRESS",
  "IN_PROGRESS",
  "ACCEPTED",
  "ACCEPTED",
  "ASSIGNED",
  "ASSIGNED",
  "ASSIGNED",
  "REQUESTED",
  "REQUESTED",
  "REQUESTED",
  "RESCHEDULED",
  "RESCHEDULED",
  "CANCELLED",
];

const VISIT_OUTCOME_SEQ: readonly FieldVisitOutcome[] = [
  "QUALIFIED_OPPORTUNITY",
  "PROPOSAL_REQUESTED",
  "DEMO_REQUESTED",
  "FOLLOW_UP_NEEDED",
  "OWNER_UNAVAILABLE",
  "NOT_INTERESTED",
];

export const SEED_FIELD_VISITS: readonly FieldVisitRecord[] = SEED_LEADS.slice(0, 20).map((lead, idx) => {
  const status = VISIT_STATUS_SEQ[idx]!;
  const isRequestedOnly = status === "REQUESTED";
  const fieldExec = isRequestedOnly ? undefined : FIELD_IDS[idx % FIELD_IDS.length]!;
  const scheduledDate = idx < 10 ? "2026-12-24" : "2026-12-27";
  return {
    id: `FV-${701 + idx}`,
    visitCode: `VST-${701 + idx}`,
    leadId: lead.id,
    businessName: lead.businessName,
    contactPerson: lead.contactPerson,
    phone: lead.phone,
    customerLocation: `${lead.area}, ${lead.town}, ${lead.district}`,
    requestedById: lead.followUpOwnerId ?? "emp-9",
    assignedById: isRequestedOnly ? undefined : "emp-2",
    fieldExecutiveId: fieldExec,
    scheduledDate,
    scheduledTime: `${String(10 + (idx % 6)).padStart(2, "0")}:00`,
    status,
    outcome: status === "COMPLETED" ? VISIT_OUTCOME_SEQ[idx % VISIT_OUTCOME_SEQ.length] : undefined,
    purpose: `On-site requirement verification & ${lead.requiredService} walkthrough`,
    visitNotes: status === "COMPLETED" ? "Verified store counters and owner requirements." : undefined,
    requirementsCollected: status === "COMPLETED" ? "Multi-user billing + GST export + inventory alerts." : undefined,
    completedAt: status === "COMPLETED" ? "2026-12-23T16:30:00Z" : undefined,
    createdAt: lead.createdAt,
    updatedAt: BASE_NOW,
  };
});

export const SEED_TIMELINE: readonly LeadTimelineEvent[] = SEED_LEADS.map((lead, idx) => ({
  id: `TL-${801 + idx}`,
  leadId: lead.id,
  type: "lead_created",
  title: "Lead Created",
  description: `${lead.businessName} registered via ${lead.source}.`,
  actorName: STAFF_SPECS.find((s) => s.id === lead.createdBy)?.name ?? "Lead Generator",
  timestamp: lead.createdAt,
}));

const PIPELINE_STAGE_MAP: Record<LeadStatus, SalesPipelineStage> = {
  NEW: "NEW_LEAD",
  ASSIGNED: "CONTACTED",
  CONTACTED: "CONTACTED",
  IN_PROGRESS: "CONTACTED",
  INTERESTED: "INTERESTED",
  FOLLOW_UP: "FOLLOW_UP",
  FOLLOW_UP_REQUIRED: "FOLLOW_UP",
  MEETING_REQUESTED: "MEETING_SCHEDULED",
  MEETING_SCHEDULED: "MEETING_SCHEDULED",
  PROPOSAL_REQUIRED: "PROPOSAL_SENT",
  NEGOTIATION_IN_PROGRESS: "NEGOTIATION",
  CONVERSION_REQUESTED: "NEGOTIATION",
  CONVERTED: "CONVERTED",
  IN_FUTURE: "LOST",
  NOT_INTERESTED: "LOST",
  LOST_REQUESTED: "LOST",
  LOST: "LOST",
  WRONG_NUMBER: "LOST",
};

export const SEED_PIPELINE_STORE: PipelineWorkspaceStore = {
  overrides: Object.fromEntries(
    SEED_LEADS.map((lead, idx) => {
      const stage = PIPELINE_STAGE_MAP[lead.status];
      const tpl = BUSINESS_TEMPLATES[idx]!;
      const prob = stage === "CONVERTED" ? 100 : stage === "LOST" ? 0 : 25 + ((idx * 10) % 60);
      const override: PipelineOpportunityOverride = {
        leadId: lead.id,
        opportunityId: `OPP-${lead.id.replace("LD-", "")}`,
        stage,
        dealValueInr: tpl.dealInr,
        currency: "INR",
        probabilityPct: prob,
        expectedClosingDate: "2027-01-15",
        lastStageUpdatedAt: lead.updatedAt,
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
      };
      return [lead.id, override];
    }),
  ),
  stageHistory: SEED_LEADS.slice(0, 20).map((lead, idx): PipelineStageTransitionEvent => ({
    id: `STG-HIS-${idx + 1}`,
    leadId: lead.id,
    fromStage: "NEW_LEAD",
    toStage: PIPELINE_STAGE_MAP[lead.status],
    changedAt: lead.updatedAt,
    changedBy: "Aarav Mehta",
    note: "Pipeline stage synchronized from executive qualification",
  })),
  proposals: SEED_LEADS.slice(0, 20).map((lead, idx): OpportunityProposalRecord => ({
    id: `PROP-${idx + 1}`,
    quoteNumber: `SCQ-2026-${201 + idx}`,
    leadId: lead.id,
    title: `${lead.businessName} — ${lead.requiredService}`,
    amountInr: BUSINESS_TEMPLATES[idx]!.dealInr,
    status: lead.status === "CONVERTED" ? "Approved" : "Sent",
    validUntil: "2027-01-31",
    createdAt: lead.createdAt,
    sentByName: "Karthik Subramanian",
  })),
};

// 20 Interconnected Clients (7 converted leads + 13 additional onboarded B2B clients linked to leads/contracts)
export const SEED_CLIENTS: readonly ClientRecord[] = Array.from({ length: 20 }, (_, idx) => {
  const lead = SEED_LEADS[idx]!;
  const tpl = BUSINESS_TEMPLATES[idx]!;
  const clientId = `CL-${2001 + idx}`;
  const contractId = `CTR-${clientId}`;
  const isYearly = idx % 3 === 0;
  const dueDay = idx < 4 ? "2026-12-15" : idx < 8 ? "2026-12-24" : "2027-01-10";
  return {
    id: clientId,
    leadId: lead.id,
    businessName: lead.businessName,
    businessCategory: lead.businessCategory,
    contactPerson: lead.contactPerson,
    phone: lead.phone,
    email: `accounts@${lead.businessName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)}.in`,
    district: lead.district,
    town: lead.town,
    area: lead.area,
    pincode: lead.pincode,
    fullAddress: lead.fullAddress,
    source: lead.source,
    locationLabel: `${lead.area}, ${lead.town}`,
    requiredService: lead.requiredService,
    priority: lead.priority,
    assignedEmployeeId: lead.followUpOwnerId ?? "emp-9",
    activeContractId: contractId,
    billingCycle: isYearly ? "YEARLY" : "MONTHLY",
    billAmountInr: tpl.dealInr,
    billingStartDate: "2026-11-01",
    contractEndDate: "2027-10-31",
    nextDueDate: dueDay,
    nextRenewalDate: idx < 5 ? "2026-12-30" : "2027-10-31",
    autoRenewalEnabled: true,
    yearlyRenewalAmountInr: Math.round(tpl.dealInr * 0.25),
    paymentStatus: idx < 4 ? "OVERDUE" : idx < 10 ? "PARTIAL" : "PAID",
    status: "ACTIVE",
    reminderDaysBefore: isYearly ? 30 : 7,
    paymentTerms: "50% Advance, Balance in 2 Milestones",
    convertedAt: lead.createdAt,
    createdAt: lead.createdAt,
    updatedAt: BASE_NOW,
  };
});

export const SEED_CONTRACTS: readonly ClientContractRecord[] = SEED_CLIENTS.map((c) => ({
  id: c.activeContractId!,
  clientId: c.id,
  leadId: c.leadId,
  quotationNumber: `SCQ-2026-${c.id.replace("CL-", "")}`,
  title: `${c.businessName} — ${c.requiredService}`,
  serviceDetails: `Annual license, setup, and support for ${c.requiredService}.`,
  lineItems: [
    {
      id: `LI-${c.id}-1`,
      description: `${c.requiredService} Core Deployment`,
      quantity: 1,
      unitPriceInr: c.billAmountInr,
      totalInr: c.billAmountInr,
    },
  ],
  totalQuotationAmountInr: c.billAmountInr,
  authorizedAdjustmentInr: 0,
  paymentPlanType: "MONTHLY_INSTALLMENT",
  installmentMonths: 3,
  billingCycle: c.billingCycle,
  startDate: c.billingStartDate,
  endDate: c.contractEndDate,
  nextRenewalDate: c.nextRenewalDate,
  autoRenewalEnabled: c.autoRenewalEnabled,
  yearlyRenewalAmountInr: c.yearlyRenewalAmountInr,
  renewalCycleNumber: 1,
  paymentTerms: c.paymentTerms,
  status: "ACTIVE",
  createdAt: c.createdAt,
  updatedAt: BASE_NOW,
}));

export const SEED_STAGES: readonly PaymentScheduleStageRecord[] = SEED_CLIENTS.map((c, idx) => {
  const paid = c.paymentStatus === "PAID" ? c.billAmountInr : Math.round(c.billAmountInr * 0.5);
  return {
    id: `STG-${3001 + idx}`,
    contractId: c.activeContractId!,
    clientId: c.id,
    sequence: 1,
    title: "Primary Milestone Invoice",
    invoiceType: "ADVANCE",
    amountInr: c.billAmountInr,
    paidAmountInr: paid,
    balanceInr: c.billAmountInr - paid,
    dueDate: c.nextDueDate,
    status: c.paymentStatus,
    createdAt: c.createdAt,
    updatedAt: BASE_NOW,
  };
});

export const SEED_BILLS: readonly ClientBillRecord[] = SEED_CLIENTS.map((c, idx) => {
  const paid = c.paymentStatus === "PAID" ? c.billAmountInr : Math.round(c.billAmountInr * 0.5);
  return {
    id: `BILL-${4001 + idx}`,
    clientId: c.id,
    contractId: c.activeContractId!,
    stageId: `STG-${3001 + idx}`,
    leadId: c.leadId,
    invoiceNumber: `INV-2026-${4001 + idx}`,
    invoiceType: "ADVANCE",
    title: `${c.businessName} — Invoice #${4001 + idx}`,
    serviceDescription: c.requiredService,
    paymentTerms: c.paymentTerms,
    quotationTotalInr: c.billAmountInr,
    previouslyPaidInr: 0,
    billingCycle: c.billingCycle,
    amountInr: c.billAmountInr,
    paidAmountInr: paid,
    balanceInr: c.billAmountInr - paid,
    billDate: "2026-11-01",
    dueDate: c.nextDueDate,
    paidAt: c.paymentStatus === "PAID" ? "2026-11-15" : undefined,
    status: c.paymentStatus,
    createdAt: c.createdAt,
    updatedAt: BASE_NOW,
  };
});

export const SEED_PAYMENTS: readonly ClientPaymentRecord[] = SEED_BILLS.map((b, idx) => ({
  id: `PAY-${5001 + idx}`,
  receiptNumber: `RCP-2026-${5001 + idx}`,
  generatedBillId: b.id,
  generatedInvoiceNumber: b.invoiceNumber,
  clientId: b.clientId,
  contractId: b.contractId,
  stageId: b.stageId,
  billId: b.id,
  leadId: b.leadId,
  description: `Payment for ${b.title}`,
  billingCycle: b.billingCycle,
  billTotalInr: b.amountInr,
  paidAmountInr: b.paidAmountInr,
  totalPaidAfterInr: b.paidAmountInr,
  balanceAfterInr: b.balanceInr,
  paymentDate: "2026-11-15",
  dueDate: b.dueDate,
  nextDueDate: b.dueDate,
  paymentMethod: idx % 2 === 0 ? "UPI" : "BANK_TRANSFER",
  status: b.status,
  referenceNo: `UTR20261115${5001 + idx}`,
  createdAt: b.createdAt,
  updatedAt: BASE_NOW,
}));

export const SEED_RENEWALS: readonly ClientRenewalRecord[] = SEED_CLIENTS.map((c, idx) => ({
  id: `REN-${6001 + idx}`,
  clientId: c.id,
  contractId: c.activeContractId!,
  cycleNumber: 1,
  startDate: c.billingStartDate,
  expiryDate: c.contractEndDate,
  renewalDueDate: c.nextRenewalDate,
  renewalAmountInr: c.yearlyRenewalAmountInr,
  billId: `BILL-${4001 + idx}`,
  invoiceNumber: `INV-2026-${4001 + idx}`,
  status: idx < 3 ? "OVERDUE" : idx < 6 ? "DUE" : "UPCOMING",
  createdAt: c.createdAt,
}));

export const SEED_QUOTATIONS: readonly Quotation[] = SEED_CONTRACTS.map((ctr, idx) => {
  const client = SEED_CLIENTS[idx]!;
  return {
    id: `QT-${7001 + idx}`,
    quoteNumber: ctr.quotationNumber,
    title: ctr.title,
    customerName: client.businessName,
    leadId: client.leadId,
    customerId: client.id,
    ownerId: client.assignedEmployeeId ?? "emp-9",
    status: idx < 10 ? "approved" : idx < 16 ? "sent" : "draft",
    items: ctr.lineItems.map((li) => ({
      id: li.id,
      description: li.description,
      quantity: li.quantity,
      unitPrice: li.unitPriceInr,
    })),
    totalAmount: ctr.totalQuotationAmountInr,
    validUntil: "2027-01-31T23:59:59Z",
    issuedAt: ctr.createdAt,
  };
});

export const SEED_CLIENT_ACTIVITY_LOGS: readonly ClientActivityLogRecord[] = SEED_CLIENTS.map((c, idx) => ({
  id: `CAL-${8001 + idx}`,
  clientId: c.id,
  contractId: c.activeContractId,
  type: "CLIENT_CONVERTED",
  title: "Client Onboarded",
  summary: `${c.businessName} converted from ${c.leadId} with contract ${c.activeContractId}.`,
  actorName: "Karthik Subramanian",
  timestamp: c.createdAt,
}));

export const SEED_NOTIFICATIONS: readonly CrmStoredNotification[] = Array.from({ length: 20 }, (_, idx) => ({
  id: `NTF-${9001 + idx}`,
  title: idx % 2 === 0 ? "Lead Assignment Update" : "Billing / Follow-up Alert",
  message:
    idx % 2 === 0
      ? `${SEED_LEADS[idx]!.businessName} assigned for follow-up & field coordination.`
      : `${SEED_CLIENTS[idx]!.businessName} invoice due on ${SEED_CLIENTS[idx]!.nextDueDate}.`,
  tone: idx < 4 ? "warning" : "info",
  module: idx % 2 === 0 ? "leads" : "billing",
  actionHref: idx % 2 === 0 ? "/admin/leads" : "/admin/clients/billing",
  read: idx > 6,
  createdAt: BASE_NOW,
}));

export const SEED_ACTIVITY_LOGS: readonly CrmActivityLogRecord[] = Array.from({ length: 24 }, (_, idx) => {
  const lead = SEED_LEADS[idx]!;
  const actor = STAFF_SPECS.find((s) => s.id === lead.createdBy) ?? STAFF_SPECS[0]!;
  return {
    id: `ACT-${10001 + idx}`,
    actorUserId: `usr-${idx % 20 + 1}`,
    actorEmployeeId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    module: idx % 3 === 0 ? "leads" : idx % 3 === 1 ? "calls" : "field_operations",
    action: idx % 3 === 0 ? "LEAD_CREATED" : idx % 3 === 1 ? "CALL_LOGGED" : "VISIT_UPDATED",
    entityType: "LEAD",
    entityId: lead.id,
    summary: `${actor.name} updated ${lead.businessName} (${lead.status}).`,
    timestamp: lead.updatedAt,
  };
});

export const SEED_SETTINGS: CrmSystemSettings = {
  brandName: "Screw CRM",
  companyCredit: "Designed & Developed by Code Blaza Technology",
  currency: "INR",
  deletedLeadRetentionDays: 7,
  defaultFollowUpReminderHours: 24,
  sessionTimeoutHours: 8,
  rememberMeDays: 7,
  lastDataResetAt: BASE_NOW,
  updatedAt: BASE_NOW,
};

// 22 Interconnected Department Meetings (strictly respecting <= 2 active meetings per employee per day)
const MEETING_DEPT_MAP: ReadonlyArray<{
  readonly deptId: string;
  readonly empIds: readonly string[];
}> = [
  { deptId: "dept-digital-marketing", empIds: ["emp-21", "emp-22", "emp-23", "emp-24", "emp-25"] },
  { deptId: "dept-web-dev", empIds: ["emp-26", "emp-27"] },
  { deptId: "dept-mobile-dev", empIds: ["emp-28", "emp-29"] },
  { deptId: "dept-software-dev", empIds: ["emp-30", "emp-33"] },
  { deptId: "dept-crm-dev", empIds: ["emp-31", "emp-32"] },
  { deptId: "dept-billing-dev", empIds: ["emp-34", "emp-35"] },
];

export const SEED_DEPARTMENT_MEETINGS: readonly DepartmentMeetingRecord[] = SEED_LEADS.slice(0, 22).map((lead, idx) => {
  const deptGroup = MEETING_DEPT_MAP[idx % MEETING_DEPT_MAP.length]!;
  const isUnassigned = idx >= 16 && idx <= 19;
  const isReportSubmitted = idx >= 6 && idx <= 10;
  const isManagerReviewed = idx < 6;
  const isRescheduleReq = idx === 20;
  const assignedEmp = isUnassigned ? undefined : deptGroup.empIds[Math.floor(idx / MEETING_DEPT_MAP.length) % deptGroup.empIds.length]!;
  // Spread across 2026-12-24..2026-12-29 so no employee exceeds 2 active meetings/day
  const day = 24 + (idx % 6);
  const scheduledDate = `2026-12-${String(day).padStart(2, "0")}`;
  const status: DepartmentMeetingRecord["status"] = isUnassigned
    ? "AWAITING_EMPLOYEE_ASSIGNMENT"
    : isManagerReviewed
      ? "MANAGER_REVIEWED"
      : isReportSubmitted
        ? "REPORT_SUBMITTED"
        : isRescheduleReq
          ? "RESCHEDULE_REQUESTED"
          : idx % 2 === 0
            ? "EMPLOYEE_ASSIGNED"
            : "MEETING_CONFIRMED";

  const hasReport = isReportSubmitted || isManagerReviewed;
  const empName = STAFF_SPECS.find((s) => s.id === assignedEmp)?.name ?? "Department Specialist";

  return {
    id: `DMTG-${4001 + idx}`,
    meetingCode: `MTG-${4001 + idx}`,
    leadId: lead.id,
    customerName: lead.businessName,
    contactPerson: lead.contactPerson,
    phone: lead.phone,
    email: `contact@${lead.businessName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10)}.in`,
    title: `${lead.requiredService} Consultation — ${lead.businessName}`,
    description: `Departmental specialist session for ${lead.businessName} (${lead.area}).`,
    departmentId: deptGroup.deptId,
    meetingType: idx % 2 === 0 ? "Online" : "Customer Location",
    meetingMode: idx % 2 === 0 ? "ONLINE" : "IN_PERSON",
    scheduledDate,
    scheduledTime: `${String(10 + (idx % 6)).padStart(2, "0")}:00`,
    location: idx % 2 === 0 ? "Google Meet" : lead.fullAddress ?? lead.area,
    priority: lead.priority,
    customerRequirements: `Looking for ${lead.requiredService} with multi-branch reporting.`,
    notes: "Scheduled by Telecaller after initial qualification.",
    requestedBy: lead.followUpOwnerId ?? "emp-9",
    assignedEmployeeId: assignedEmp,
    assignedBy: isUnassigned ? undefined : "emp-2",
    status,
    rescheduleReason: isRescheduleReq ? "Customer requested afternoon slot." : undefined,
    meetingReport: hasReport
      ? {
          attendance: "ATTENDED",
          actualStartTime: "10:05",
          actualEndTime: "10:50",
          customerRequirements: `Confirmed ${lead.requiredService} scope for 3 branches.`,
          discussionSummary: "Demonstrated core workflows, GST reports, and user permissions.",
          servicesDiscussed: lead.requiredService,
          technicalRequirements: "Cloud web access + mobile dashboard + role permissions.",
          customerBudget: "₹1,20,000 – ₹1,80,000",
          customerInterestLevel: "HIGH",
          customerFeedback: "Positive response; requested commercial proposal.",
          outcome: "QUALIFIED_FOR_PROPOSAL",
          nextAction: "Issue quotation & follow up within 48 hours.",
          followUpRecommendation: "Telecaller to send quotation and schedule closing call.",
          submittedAt: BASE_NOW,
          submittedById: assignedEmp!,
          submittedByName: empName,
        }
      : undefined,
    managerReview: isManagerReviewed
      ? {
          decision: "APPROVED",
          notes: "Report approved. Proceed with commercial proposal.",
          reviewedById: "emp-2",
          reviewedByName: "Aarav Mehta",
          reviewedAt: BASE_NOW,
        }
      : undefined,
    assignmentHistory: isUnassigned
      ? []
      : [
          {
            id: `MASH-${idx + 1}`,
            meetingId: `DMTG-${4001 + idx}`,
            newEmployeeId: assignedEmp!,
            assignedById: "emp-2",
            assignedByName: "Aarav Mehta",
            reason: "Assigned to available department specialist",
            timestamp: BASE_NOW,
          },
        ],
    createdAt: lead.createdAt,
    updatedAt: BASE_NOW,
  };
});

// 20 Interconnected Approval Requests for Manager Approval Center
export const SEED_APPROVAL_REQUESTS: readonly ApprovalRequestRecord[] = [
  ...SEED_LEADS.slice(7, 13).map((lead, idx): ApprovalRequestRecord => ({
    id: `APR-${901 + idx}`,
    type: idx % 2 === 0 ? "CONVERSION_REQUEST" : "LOST_REQUEST",
    leadId: lead.id,
    customerName: lead.businessName,
    requestedById: lead.followUpOwnerId ?? "emp-9",
    requestedByName: STAFF_SPECS.find((s) => s.id === (lead.followUpOwnerId ?? "emp-9"))?.name ?? "Telecaller",
    assignedEmployeeId: lead.followUpOwnerId,
    title: idx % 2 === 0 ? `Conversion Request — ${lead.businessName}` : `Lost Lead Request — ${lead.businessName}`,
    details: idx % 2 === 0
      ? `Customer confirmed commercials for ${lead.requiredService}. Ready for Client onboarding.`
      : `Customer deferred purchase due to budget freeze.`,
    supportingNotes: "Submitted by Telecaller for Sales Manager approval.",
    status: "PENDING",
    submittedAt: BASE_NOW,
    updatedAt: BASE_NOW,
  })),
  ...SEED_DEPARTMENT_MEETINGS.slice(6, 11).map((m, idx): ApprovalRequestRecord => ({
    id: `APR-${910 + idx}`,
    type: "MEETING_REPORT",
    leadId: m.leadId,
    customerName: m.customerName,
    requestedById: m.assignedEmployeeId ?? "emp-26",
    requestedByName: m.meetingReport?.submittedByName ?? "Department Specialist",
    assignedEmployeeId: m.assignedEmployeeId,
    departmentId: m.departmentId,
    relatedEntityId: m.id,
    title: `Meeting Report Review — ${m.customerName}`,
    details: m.meetingReport?.discussionSummary ?? "Meeting report submitted for review.",
    supportingNotes: m.meetingReport?.followUpRecommendation,
    status: "PENDING",
    submittedAt: BASE_NOW,
    updatedAt: BASE_NOW,
  })),
  ...SEED_FIELD_VISITS.slice(0, 9).map((fv, idx): ApprovalRequestRecord => ({
    id: `APR-${920 + idx}`,
    type: idx === 8 ? "MEETING_RESCHEDULE" : "FIELD_VISIT_REPORT",
    leadId: fv.leadId,
    customerName: fv.businessName,
    requestedById: fv.fieldExecutiveId ?? "emp-15",
    requestedByName: STAFF_SPECS.find((s) => s.id === (fv.fieldExecutiveId ?? "emp-15"))?.name ?? "Field Executive",
    assignedEmployeeId: fv.fieldExecutiveId,
    relatedEntityId: fv.id,
    title: idx === 8 ? `Meeting Reschedule — ${fv.businessName}` : `Field Visit Report — ${fv.businessName}`,
    details: fv.visitNotes ?? "On-site visit completed and awaiting manager review.",
    status: idx < 4 ? "APPROVED" : "PENDING",
    decisionReason: idx < 4 ? "Verified and approved by Sales Manager." : undefined,
    decidedById: idx < 4 ? "emp-2" : undefined,
    decidedByName: idx < 4 ? "Aarav Mehta" : undefined,
    decidedAt: idx < 4 ? BASE_NOW : undefined,
    submittedAt: BASE_NOW,
    updatedAt: BASE_NOW,
  })),
];

export const SEED_CLIENT_LIFECYCLES: readonly ClientLifecycleRecord[] =
  SEED_CLIENTS.map((client, idx) => {
    const lead = SEED_LEADS[idx];
    const confDate = `2026-11-${String((idx % 20) + 1).padStart(2, "0")}`;
    const hasReq = idx < 17;
    const hasQuote = idx < 14;
    const hasTerms = idx < 11;
    const hasInv = idx < 9;
    const hasPay = client.paymentStatus === "PAID" || client.paymentStatus === "PARTIAL";
    const isDeployed = idx < 4;

    return {
      id: `LC-${client.id}`,
      clientId: client.id,
      leadId: client.leadId,
      clientName: client.businessName,
      leadCreatorId: lead?.createdBy ?? "emp-4",
      salesEmployeeId: client.assignedEmployeeId ?? "emp-9",
      confirmedDate: confDate,
      lifecycleStatus: isDeployed
        ? "DEPLOYED"
        : client.paymentStatus === "PAID"
          ? "DEPLOYMENT_PENDING"
          : client.paymentStatus === "PARTIAL"
            ? "PARTIALLY_PAID"
            : hasInv
              ? "INVOICED"
              : hasTerms
                ? "TERMS_SIGNED"
                : hasQuote
                  ? "QUOTATION_SENT"
                  : "CONFIRMED",
      milestones: {
        CLIENT_CONFIRMED: {
          key: "CLIENT_CONFIRMED",
          date: confDate,
          status: "COMPLETED",
          responsibleEmployeeId: "emp-2",
          responsibleEmployeeName: "Aarav Mehta",
          updatedAt: BASE_NOW,
          notes: "Approved by Sales Manager.",
        },
        REQUIREMENT_RECEIVED: hasReq
          ? {
              key: "REQUIREMENT_RECEIVED",
              date: `2026-11-${String((idx % 20) + 2).padStart(2, "0")}`,
              status: "COMPLETED",
              responsibleEmployeeId: client.assignedEmployeeId,
              responsibleEmployeeName: "Karthik Subramanian",
              updatedAt: BASE_NOW,
              notes: `Requirements gathered for ${client.requiredService}.`,
            }
          : { key: "REQUIREMENT_RECEIVED", status: "PENDING" },
        QUOTATION_SENT: hasQuote
          ? {
              key: "QUOTATION_SENT",
              date: `2026-11-${String((idx % 20) + 3).padStart(2, "0")}`,
              status: "COMPLETED",
              responsibleEmployeeId: client.assignedEmployeeId,
              responsibleEmployeeName: "Karthik Subramanian",
              updatedAt: BASE_NOW,
              documentRef: `SCQ-2026-${client.id.replace("CL-", "")}`,
            }
          : { key: "QUOTATION_SENT", status: "PENDING" },
        TERMS_SIGNED: hasTerms
          ? {
              key: "TERMS_SIGNED",
              date: `2026-11-${String((idx % 20) + 4).padStart(2, "0")}`,
              status: "COMPLETED",
              responsibleEmployeeId: client.assignedEmployeeId,
              responsibleEmployeeName: "Karthik Subramanian",
              updatedAt: BASE_NOW,
              documentRef: `MSA-${client.id}.pdf`,
            }
          : { key: "TERMS_SIGNED", status: "PENDING" },
        INVOICE_GENERATED: hasInv
          ? {
              key: "INVOICE_GENERATED",
              date: `2026-11-${String((idx % 20) + 5).padStart(2, "0")}`,
              status: "COMPLETED",
              responsibleEmployeeId: "emp-2",
              responsibleEmployeeName: "Aarav Mehta",
              updatedAt: BASE_NOW,
              documentRef: `INV-2026-${4001 + idx}`,
            }
          : { key: "INVOICE_GENERATED", status: "PENDING" },
        PAYMENT_HISTORY: hasPay
          ? {
              key: "PAYMENT_HISTORY",
              date: "2026-11-15",
              status: "COMPLETED",
              responsibleEmployeeId: "emp-2",
              responsibleEmployeeName: "Aarav Mehta",
              updatedAt: BASE_NOW,
            }
          : { key: "PAYMENT_HISTORY", status: "PENDING" },
        FINAL_DEPLOYMENT: isDeployed
          ? {
              key: "FINAL_DEPLOYMENT",
              date: `2026-12-${String(10 + idx).padStart(2, "0")}`,
              status: "COMPLETED",
              responsibleEmployeeId: "emp-26",
              responsibleEmployeeName: "Gokulakrishnan (Dev)",
              updatedAt: BASE_NOW,
              notes: "Production rollout verified with client sign-off.",
            }
          : { key: "FINAL_DEPLOYMENT", status: "PENDING" },
      },
      requirement: {
        requirementReceivedDate: hasReq
          ? `2026-11-${String((idx % 20) + 2).padStart(2, "0")}`
          : undefined,
        requirementSubmittedBy: client.contactPerson,
        requirementAssignedTo: client.assignedEmployeeId ?? "emp-9",
        requirementSummary: hasReq
          ? `${client.requiredService} implementation with GST & multi-user access`
          : undefined,
        detailedRequirements: hasReq
          ? `Full setup for ${client.businessName} (${client.area}, ${client.town}).`
          : undefined,
        requiredServices: client.requiredService,
        technicalRequirements: hasReq ? "Web + Mobile cloud access, daily backups" : undefined,
        expectedDeliveryDate: "2027-01-15",
        priority: (client.priority as ClientLifecycleRecord["requirement"]["priority"]) || "Medium",
        requirementStatus: hasReq ? "APPROVED" : "NOT_RECEIVED",
        supportingDocRefs: hasReq ? `REQ-${client.id}.pdf` : undefined,
        updatedBy: hasReq ? "Karthik Subramanian" : undefined,
        updatedAt: hasReq ? BASE_NOW : undefined,
      },
      deployment: isDeployed
        ? {
            plannedDeploymentDate: `2026-12-${String(8 + idx).padStart(2, "0")}`,
            actualDeploymentDate: `2026-12-${String(10 + idx).padStart(2, "0")}`,
            deploymentStatus: "DEPLOYED",
            deployedVersion: "v3.2.0",
            deploymentEnvironment: "Production Cloud",
            deploymentNotes: "Deployed and handed over to client team.",
            responsibleEmployeeId: "emp-26",
            responsibleEmployeeName: "Gokulakrishnan (Dev)",
            verifiedBy: "Aarav Mehta",
            verificationDate: `2026-12-${String(10 + idx).padStart(2, "0")}`,
          }
        : {
            plannedDeploymentDate: "2027-01-15",
            deploymentStatus: idx < 7 ? "IN_PROGRESS" : "NOT_STARTED",
          },
      lastUpdatedBy: isDeployed ? "Gokulakrishnan (Dev)" : "Aarav Mehta",
      lastUpdatedAt: BASE_NOW,
      auditHistory: [
        {
          id: `AUD-${client.id}-1`,
          clientId: client.id,
          fieldChanged: "LIFECYCLE_INITIALIZED",
          previousValue: "NONE",
          newValue: `CONFIRMED (${confDate})`,
          updatedBy: "Aarav Mehta",
          updatedAt: BASE_NOW,
          reason: "Initial client conversion & lifecycle setup.",
        },
      ],
    };
  });
