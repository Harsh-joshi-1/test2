import bcrypt from 'bcryptjs';

export interface Role {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  name: string;
}

export interface Employee {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  password_hash: string;
  role_id: number;
  department_id: number | null;
  designation: string;
  reporting_manager_id: string | null;
  joining_date: string;
  phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  bank_name: string;
  bank_account_no: string;
  bank_ifsc: string;
  photo_url: string | null;
  address: string;
  refresh_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: number;
  employee_id: string;
  date: string;
  status: string;
  check_in: string | null;
  check_out: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  approved_by: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalance {
  id: number;
  employee_id: string;
  year: number;
  sick_leave: number;
  casual_leave: number;
  earned_leave: number;
}

export interface PayrollCycle {
  id: number;
  month: number;
  year: number;
  is_locked: boolean;
  locked_at: string | null;
  locked_by: string | null;
}

export interface PayrollRecord {
  id: string;
  employee_id: string;
  payroll_cycle_id: number;
  basic_salary: number;
  hra: number;
  allowances: number;
  bonus: number;
  pf: number;
  tax: number;
  other_deductions: number;
  net_salary: number;
  status: string;
  released_at: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: string;
  due_date: string;
  assigned_to: string;
  assigned_by: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  comment: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  publish_date: string;
  expiry_date: string;
  created_by: string;
  created_at: string;
}

export interface Holiday {
  id: number;
  name: string;
  date: string;
  type: string;
  year: number;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_id: string | null;
  action: string;
  details: string;
  ip_address: string | null;
  previous_value: any;
  new_value: any;
  created_at: string;
}

const DEFAULT_PASSWORD_HASH = bcrypt.hashSync('password123', 10);

export const mockRoles: Role[] = [
  { id: 1, name: 'Employee' },
  { id: 2, name: 'Manager' },
  { id: 3, name: 'Finance' },
  { id: 4, name: 'HR/Admin' },
];

export const mockDepartments: Department[] = [
  { id: 1, name: 'Engineering' },
  { id: 2, name: 'Human Resources' },
  { id: 3, name: 'Finance' },
  { id: 4, name: 'Operations' },
];

export const mockEmployees: Employee[] = [
  {
    id: 'e1111111-1111-1111-1111-111111111111',
    employee_code: 'GV-001',
    first_name: 'Aditi',
    last_name: 'Sharma',
    email: 'admin@greyvolk.com',
    password_hash: DEFAULT_PASSWORD_HASH,
    role_id: 4, // HR/Admin
    department_id: 2,
    designation: 'HR Director',
    reporting_manager_id: null,
    joining_date: '2023-01-15',
    phone: '9876543210',
    emergency_contact_name: 'Rajesh Sharma',
    emergency_contact_phone: '9876543211',
    bank_name: 'HDFC Bank',
    bank_account_no: '50100012345678',
    bank_ifsc: 'HDFC0000001',
    photo_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    address: '123 Corporate Row, New Delhi, India',
    refresh_token: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e2222222-2222-2222-2222-222222222222',
    employee_code: 'GV-002',
    first_name: 'Vikram',
    last_name: 'Singh',
    email: 'manager@greyvolk.com',
    password_hash: DEFAULT_PASSWORD_HASH,
    role_id: 2, // Manager
    department_id: 1,
    designation: 'Engineering Manager',
    reporting_manager_id: null,
    joining_date: '2023-03-10',
    phone: '9876543220',
    emergency_contact_name: 'Sita Singh',
    emergency_contact_phone: '9876543221',
    bank_name: 'ICICI Bank',
    bank_account_no: '000701012345',
    bank_ifsc: 'ICIC0000007',
    photo_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    address: '456 Tech Park Boulevard, New Delhi, India',
    refresh_token: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e3333333-3333-3333-3333-333333333333',
    employee_code: 'GV-003',
    first_name: 'Neha',
    last_name: 'Gupta',
    email: 'finance@greyvolk.com',
    password_hash: DEFAULT_PASSWORD_HASH,
    role_id: 3, // Finance
    department_id: 3,
    designation: 'Finance Controller',
    reporting_manager_id: null,
    joining_date: '2023-05-20',
    phone: '9876543230',
    emergency_contact_name: 'Amit Gupta',
    emergency_contact_phone: '9876543231',
    bank_name: 'SBI',
    bank_account_no: '30001234567',
    bank_ifsc: 'SBIN0000101',
    photo_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    address: '789 Ledger Plaza, New Delhi, India',
    refresh_token: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e4444444-4444-4444-4444-444444444444',
    employee_code: 'GV-004',
    first_name: 'Rohan',
    last_name: 'Mehta',
    email: 'employee@greyvolk.com',
    password_hash: DEFAULT_PASSWORD_HASH,
    role_id: 1, // Employee
    department_id: 1,
    designation: 'Software Engineer',
    reporting_manager_id: 'e2222222-2222-2222-2222-222222222222',
    joining_date: '2024-01-10',
    phone: '9876543240',
    emergency_contact_name: 'Karan Mehta',
    emergency_contact_phone: '9876543241',
    bank_name: 'Axis Bank',
    bank_account_no: '912010012345678',
    bank_ifsc: 'UTIB0000005',
    photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    address: '101 Developer Lane, New Delhi, India',
    refresh_token: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e5555555-5555-5555-5555-555555555555',
    employee_code: 'GV-TEST',
    first_name: 'Test',
    last_name: 'User',
    email: 'test@greyvolk.com',
    password_hash: DEFAULT_PASSWORD_HASH,
    role_id: 1, // Employee
    department_id: 1,
    designation: 'QA Tester',
    reporting_manager_id: 'e2222222-2222-2222-2222-222222222222',
    joining_date: '2026-06-30',
    phone: '9999999999',
    emergency_contact_name: 'Emergency Contact',
    emergency_contact_phone: '9999999998',
    bank_name: 'Test Bank',
    bank_account_no: '1234567890',
    bank_ifsc: 'TEST0000001',
    photo_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    address: '777 QA Sandbox, New Delhi, India',
    refresh_token: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

export const mockAttendance: Attendance[] = [
  {
    id: 1,
    employee_id: 'e4444444-4444-4444-4444-444444444444',
    date: '2026-06-29',
    status: 'Present',
    check_in: '09:15:00',
    check_out: '18:05:00',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    employee_id: 'e4444444-4444-4444-4444-444444444444',
    date: '2026-06-30',
    status: 'Present',
    check_in: '09:02:00',
    check_out: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    employee_id: 'e2222222-2222-2222-2222-222222222222',
    date: '2026-06-30',
    status: 'WFH',
    check_in: '09:00:00',
    check_out: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockLeaveRequests: LeaveRequest[] = [
  {
    id: 'l1111111-1111-1111-1111-111111111111',
    employee_id: 'e4444444-4444-4444-4444-444444444444',
    leave_type: 'Sick',
    start_date: '2026-07-10',
    end_date: '2026-07-11',
    reason: 'Dental checkup',
    status: 'Pending',
    approved_by: null,
    remarks: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockLeaveBalances: LeaveBalance[] = [
  { id: 1, employee_id: 'e1111111-1111-1111-1111-111111111111', year: 2026, sick_leave: 12, casual_leave: 12, earned_leave: 15 },
  { id: 2, employee_id: 'e2222222-2222-2222-2222-222222222222', year: 2026, sick_leave: 11, casual_leave: 12, earned_leave: 14 },
  { id: 3, employee_id: 'e3333333-3333-3333-3333-333333333333', year: 2026, sick_leave: 12, casual_leave: 12, earned_leave: 15 },
  { id: 4, employee_id: 'e4444444-4444-4444-4444-444444444444', year: 2026, sick_leave: 12, casual_leave: 10, earned_leave: 15 },
  { id: 5, employee_id: 'e5555555-5555-5555-5555-555555555555', year: 2026, sick_leave: 12, casual_leave: 12, earned_leave: 15 }
];

export const mockPayrollCycles: PayrollCycle[] = [
  { id: 1, month: 5, year: 2026, is_locked: true, locked_at: '2026-05-31T18:00:00Z', locked_by: 'e3333333-3333-3333-3333-333333333333' },
  { id: 2, month: 6, year: 2026, is_locked: false, locked_at: null, locked_by: null },
];

export const mockPayrollRecords: PayrollRecord[] = [
  {
    id: 'p1111111-1111-1111-1111-111111111111',
    employee_id: 'e4444444-4444-4444-4444-444444444444',
    payroll_cycle_id: 1, // May 2026 (Locked)
    basic_salary: 60000.00,
    hra: 20000.00,
    allowances: 10000.00,
    bonus: 5000.00,
    pf: 3000.00,
    tax: 2000.00,
    other_deductions: 0.00,
    net_salary: 90000.00,
    status: 'Released',
    released_at: '2026-06-01T10:00:00Z',
  },
  {
    id: 'p2222222-2222-2222-2222-222222222222',
    employee_id: 'e4444444-4444-4444-4444-444444444444',
    payroll_cycle_id: 2, // June 2026 (Draft/Unlocked)
    basic_salary: 60000.00,
    hra: 20000.00,
    allowances: 10000.00,
    bonus: 5000.00,
    pf: 3000.00,
    tax: 2000.00,
    other_deductions: 0.00,
    net_salary: 90000.00,
    status: 'Draft',
    released_at: null,
  },
];

export const mockTasks: Task[] = [
  {
    id: 't1111111-1111-1111-1111-111111111111',
    title: 'Migrate DB to Neon',
    description: 'Prepare schemas, deploy migrations, and point config files to Neon PostgreSQL connection URL.',
    priority: 'High',
    due_date: '2026-07-05',
    assigned_to: 'e4444444-4444-4444-4444-444444444444',
    assigned_by: 'e2222222-2222-2222-2222-222222222222',
    status: 'In Progress',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockTaskComments: TaskComment[] = [
  {
    id: 'tc111111-1111-1111-1111-111111111111',
    task_id: 't1111111-1111-1111-1111-111111111111',
    author_id: 'e4444444-4444-4444-4444-444444444444',
    comment: 'I am drafting the DDL scripts today. Will test locally first.',
    created_at: new Date().toISOString(),
  },
];

export const mockAnnouncements: Announcement[] = [
  {
    id: 'a1111111-1111-1111-1111-111111111111',
    title: 'Welcome to Grey Volk HRMS!',
    description: 'We are thrilled to launch the new Grey Volk Internal Human Resource Management System. Employees can now track attendance, request leaves, and download payslips directly here.',
    publish_date: new Date().toISOString().split('T')[0],
    expiry_date: '2026-12-31',
    created_by: 'e1111111-1111-1111-1111-111111111111',
    created_at: new Date().toISOString(),
  },
];

export const mockHolidays: Holiday[] = [
  {
    id: 1,
    name: 'Independence Day',
    date: '2026-08-15',
    type: 'Public',
    year: 2026,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'Grey Volk Foundation Day',
    date: '2026-10-10',
    type: 'Company',
    year: 2026,
    created_at: new Date().toISOString(),
  },
];

export const mockAuditLogs: AuditLog[] = [
  {
    id: 1,
    user_id: 'e1111111-1111-1111-1111-111111111111',
    action: 'SYSTEM_STARTUP',
    details: 'Internal HRMS system initialized in mock mode.',
    ip_address: '127.0.0.1',
    previous_value: null,
    new_value: null,
    created_at: new Date().toISOString(),
  },
];
