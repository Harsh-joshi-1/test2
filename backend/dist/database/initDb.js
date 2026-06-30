"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
dotenv_1.default.config();
const schemaSql = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Roles Table
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL
);

-- Departments Table
CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Employees Table
CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_code VARCHAR(50) UNIQUE NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NOT NULL REFERENCES roles(id),
  department_id INT REFERENCES departments(id) ON DELETE SET NULL,
  designation VARCHAR(100) NOT NULL,
  reporting_manager_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  joining_date DATE NOT NULL,
  phone VARCHAR(20) NOT NULL,
  emergency_contact_name VARCHAR(100) NOT NULL,
  emergency_contact_phone VARCHAR(20) NOT NULL,
  bank_name VARCHAR(100) NOT NULL,
  bank_account_no VARCHAR(50) NOT NULL,
  bank_ifsc VARCHAR(20) NOT NULL,
  photo_url VARCHAR(255),
  address TEXT NOT NULL,
  refresh_token TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Attendance Table
CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status VARCHAR(20) NOT NULL,
  check_in TIME,
  check_out TIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(employee_id, date)
);

-- Leave Requests Table
CREATE TABLE IF NOT EXISTS leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  approved_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leave Balances Table
CREATE TABLE IF NOT EXISTS leave_balances (
  id SERIAL PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  year INT NOT NULL,
  sick_leave DECIMAL(4,2) DEFAULT 12.00,
  casual_leave DECIMAL(4,2) DEFAULT 12.00,
  earned_leave DECIMAL(4,2) DEFAULT 15.00,
  UNIQUE(employee_id, year)
);

-- Payroll Cycles Table
CREATE TABLE IF NOT EXISTS payroll_cycles (
  id SERIAL PRIMARY KEY,
  month INT NOT NULL,
  year INT NOT NULL,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  locked_at TIMESTAMP,
  locked_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  UNIQUE(month, year)
);

-- Payroll Records Table
CREATE TABLE IF NOT EXISTS payroll_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  payroll_cycle_id INT NOT NULL REFERENCES payroll_cycles(id) ON DELETE CASCADE,
  basic_salary DECIMAL(12,2) NOT NULL,
  hra DECIMAL(12,2) NOT NULL,
  allowances DECIMAL(12,2) NOT NULL,
  bonus DECIMAL(12,2) NOT NULL,
  pf DECIMAL(12,2) NOT NULL,
  tax DECIMAL(12,2) NOT NULL,
  other_deductions DECIMAL(12,2) NOT NULL,
  net_salary DECIMAL(12,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Draft',
  released_at TIMESTAMP,
  UNIQUE(employee_id, payroll_cycle_id)
);

-- Tasks Table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL,
  due_date DATE NOT NULL,
  assigned_to UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'Not Started',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Task Comments Table
CREATE TABLE IF NOT EXISTS task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Announcements Table
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  publish_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  created_by UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Holidays Table
CREATE TABLE IF NOT EXISTS holidays (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  date DATE UNIQUE NOT NULL,
  type VARCHAR(20) NOT NULL,
  year INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  details TEXT NOT NULL,
  ip_address VARCHAR(45),
  previous_value JSONB,
  new_value JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;
async function main() {
    console.log('[DB Init] Connecting to Database...');
    if (!process.env.DATABASE_URL) {
        console.error('[DB Init] Error: DATABASE_URL environment variable is missing.');
        process.exit(1);
    }
    const pool = new pg_1.Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL.includes('neon.tech') || process.env.DATABASE_URL.includes('sslmode=require')
            ? { rejectUnauthorized: false }
            : false,
    });
    try {
        const client = await pool.connect();
        console.log('[DB Init] Connection established. Executing DDL schemas...');
        await client.query(schemaSql);
        console.log('[DB Init] Tables created successfully. Seeding default roles & departments...');
        await client.query(`
      INSERT INTO roles (id, name) VALUES 
        (1, 'Employee'), 
        (2, 'Manager'), 
        (3, 'Finance'), 
        (4, 'HR/Admin')
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
        await client.query(`
      INSERT INTO departments (id, name) VALUES 
        (1, 'Engineering'), 
        (2, 'Human Resources'), 
        (3, 'Finance'), 
        (4, 'Operations')
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);
        const checkAdmin = await client.query(`SELECT id FROM employees WHERE email = 'admin@greyvolk.com'`);
        if (checkAdmin.rows.length === 0) {
            console.log('[DB Init] Seeding default admin, manager, finance, employee and test users...');
            const hashedPw = await bcryptjs_1.default.hash('password123', 10);
            // Admin
            const adminRes = await client.query(`
        INSERT INTO employees (
          employee_code, first_name, last_name, email, password_hash, role_id, department_id,
          designation, joining_date, phone, emergency_contact_name, emergency_contact_phone,
          bank_name, bank_account_no, bank_ifsc, photo_url, address
        ) VALUES (
          'GV-001', 'Aditi', 'Sharma', 'admin@greyvolk.com', $1, 4, 2,
          'HR Director', '2023-01-15', '9876543210', 'Rajesh Sharma', '9876543211',
          'HDFC Bank', '50100012345678', 'HDFC0000001', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
          '123 Corporate Row, New Delhi, India'
        ) RETURNING id;
      `, [hashedPw]);
            // Manager
            const managerRes = await client.query(`
        INSERT INTO employees (
          employee_code, first_name, last_name, email, password_hash, role_id, department_id,
          designation, joining_date, phone, emergency_contact_name, emergency_contact_phone,
          bank_name, bank_account_no, bank_ifsc, photo_url, address
        ) VALUES (
          'GV-002', 'Vikram', 'Singh', 'manager@greyvolk.com', $1, 2, 1,
          'Engineering Manager', '2023-03-10', '9876543220', 'Sita Singh', '9876543221',
          'ICICI Bank', '000701012345', 'ICIC0000007', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
          '456 Tech Park Boulevard, New Delhi, India'
        ) RETURNING id;
      `, [hashedPw]);
            // Finance
            const financeRes = await client.query(`
        INSERT INTO employees (
          employee_code, first_name, last_name, email, password_hash, role_id, department_id,
          designation, joining_date, phone, emergency_contact_name, emergency_contact_phone,
          bank_name, bank_account_no, bank_ifsc, photo_url, address
        ) VALUES (
          'GV-003', 'Neha', 'Gupta', 'finance@greyvolk.com', $1, 3, 3,
          'Finance Controller', '2023-05-20', '9876543230', 'Amit Gupta', '9876543231',
          'SBI', '30001234567', 'SBIN0000101', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
          '789 Ledger Plaza, New Delhi, India'
        ) RETURNING id;
      `, [hashedPw]);
            // Employee (under Manager)
            const empRes = await client.query(`
        INSERT INTO employees (
          employee_code, first_name, last_name, email, password_hash, role_id, department_id,
          designation, reporting_manager_id, joining_date, phone, emergency_contact_name, emergency_contact_phone,
          bank_name, bank_account_no, bank_ifsc, photo_url, address
        ) VALUES (
          'GV-004', 'Rohan', 'Mehta', 'employee@greyvolk.com', $1, 1, 1,
          'Software Engineer', $2, '2024-01-10', '9876543240', 'Karan Mehta', '9876543241',
          'Axis Bank', '912010012345678', 'UTIB0000005', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
          '101 Developer Lane, New Delhi, India'
        ) RETURNING id;
      `, [hashedPw, managerRes.rows[0].id]);
            // Test Employee (under Manager)
            const testRes = await client.query(`
        INSERT INTO employees (
          employee_code, first_name, last_name, email, password_hash, role_id, department_id,
          designation, reporting_manager_id, joining_date, phone, emergency_contact_name, emergency_contact_phone,
          bank_name, bank_account_no, bank_ifsc, photo_url, address
        ) VALUES (
          'GV-TEST', 'Test', 'User', 'test@greyvolk.com', $1, 1, 1,
          'QA Tester', $2, '2026-06-30', '9999999999', 'Emergency Contact', '9999999998',
          'Test Bank', '1234567890', 'TEST0000001', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
          '777 QA Sandbox, New Delhi, India'
        ) RETURNING id;
      `, [hashedPw, managerRes.rows[0].id]);
            // Seed Leave Balances for 2026
            const year = new Date().getFullYear();
            const allIds = [adminRes.rows[0].id, managerRes.rows[0].id, financeRes.rows[0].id, empRes.rows[0].id, testRes.rows[0].id];
            for (const eid of allIds) {
                await client.query(`
          INSERT INTO leave_balances (employee_id, year, sick_leave, casual_leave, earned_leave)
          VALUES ($1, $2, 12, 12, 15);
        `, [eid, year]);
            }
            console.log('[DB Init] Seeding completed.');
        }
        else {
            console.log('[DB Init] Seed data already present. Skipping...');
        }
        client.release();
        console.log('[DB Init] Complete.');
        process.exit(0);
    }
    catch (err) {
        console.error('[DB Init] Error during initialization:', err.message);
        process.exit(1);
    }
}
main();
