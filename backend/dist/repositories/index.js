"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogRepository = exports.AnnouncementRepository = exports.HolidayRepository = exports.TaskRepository = exports.PayrollRepository = exports.LeaveRepository = exports.AttendanceRepository = exports.EmployeeRepository = void 0;
const db_1 = require("../config/db");
const mock = __importStar(require("./mockData"));
function generateId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}
// ==========================================
// 1. Employee Repository
// ==========================================
exports.EmployeeRepository = {
    async findByEmail(email) {
        if (db_1.useMockDb) {
            const emp = mock.mockEmployees.find(e => e.email.toLowerCase() === email.toLowerCase());
            return emp ? { ...emp } : null;
        }
        const sql = `
      SELECT e.*, r.name as role_name, d.name as department_name 
      FROM employees e
      LEFT JOIN roles r ON e.role_id = r.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE LOWER(e.email) = LOWER($1)
    `;
        const res = await (0, db_1.query)(sql, [email]);
        return res.rows[0] || null;
    },
    async findById(id) {
        if (db_1.useMockDb) {
            const emp = mock.mockEmployees.find(e => e.id === id);
            return emp ? { ...emp } : null;
        }
        const sql = `
      SELECT e.*, r.name as role_name, d.name as department_name 
      FROM employees e
      LEFT JOIN roles r ON e.role_id = r.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.id = $1
    `;
        const res = await (0, db_1.query)(sql, [id]);
        return res.rows[0] || null;
    },
    async findAll(filters) {
        if (db_1.useMockDb) {
            let emps = [...mock.mockEmployees];
            if (filters?.name) {
                const term = filters.name.toLowerCase();
                emps = emps.filter(e => `${e.first_name} ${e.last_name}`.toLowerCase().includes(term));
            }
            if (filters?.departmentId) {
                emps = emps.filter(e => e.department_id === Number(filters.departmentId));
            }
            if (filters?.employeeCode) {
                emps = emps.filter(e => e.employee_code.toLowerCase().includes(filters.employeeCode.toLowerCase()));
            }
            return emps.map(e => {
                const role = mock.mockRoles.find(r => r.id === e.role_id)?.name || 'Employee';
                const dept = mock.mockDepartments.find(d => d.id === e.department_id)?.name || null;
                const manager = mock.mockEmployees.find(m => m.id === e.reporting_manager_id);
                const managerName = manager ? `${manager.first_name} ${manager.last_name}` : null;
                return {
                    ...e,
                    role_name: role,
                    department_name: dept,
                    manager_name: managerName
                };
            });
        }
        let sql = `
      SELECT e.*, r.name as role_name, d.name as department_name,
             CONCAT(m.first_name, ' ', m.last_name) as manager_name
      FROM employees e
      LEFT JOIN roles r ON e.role_id = r.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employees m ON e.reporting_manager_id = m.id
      WHERE 1=1
    `;
        const params = [];
        if (filters?.name) {
            params.push(`%${filters.name}%`);
            sql += ` AND (CONCAT(e.first_name, ' ', e.last_name) ILIKE $${params.length})`;
        }
        if (filters?.departmentId) {
            params.push(filters.departmentId);
            sql += ` AND e.department_id = $${params.length}`;
        }
        if (filters?.employeeCode) {
            params.push(`%${filters.employeeCode}%`);
            sql += ` AND e.employee_code ILIKE $${params.length}`;
        }
        sql += ` ORDER BY e.employee_code ASC`;
        const res = await (0, db_1.query)(sql, params);
        return res.rows;
    },
    async update(id, data) {
        if (db_1.useMockDb) {
            const index = mock.mockEmployees.findIndex(e => e.id === id);
            if (index === -1)
                return null;
            mock.mockEmployees[index] = {
                ...mock.mockEmployees[index],
                ...data,
                updated_at: new Date().toISOString()
            };
            return { ...mock.mockEmployees[index] };
        }
        const setClauses = [];
        const params = [id];
        let index = 2;
        for (const [key, val] of Object.entries(data)) {
            if (key === 'id')
                continue;
            setClauses.push(`${key} = $${index++}`);
            params.push(val);
        }
        if (setClauses.length === 0)
            return this.findById(id);
        const sql = `
      UPDATE employees 
      SET ${setClauses.join(', ')}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, params);
        return res.rows[0] || null;
    },
    async create(data) {
        const id = db_1.useMockDb ? generateId() : undefined;
        if (db_1.useMockDb) {
            const newEmp = {
                ...data,
                id: id,
                refresh_token: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            mock.mockEmployees.push(newEmp);
            // Create initial leave balances for current year
            mock.mockLeaveBalances.push({
                id: mock.mockLeaveBalances.length + 1,
                employee_id: newEmp.id,
                year: new Date().getFullYear(),
                sick_leave: 12.0,
                casual_leave: 12.0,
                earned_leave: 15.0
            });
            return newEmp;
        }
        const sql = `
      INSERT INTO employees (
        employee_code, first_name, last_name, email, password_hash, role_id, department_id,
        designation, reporting_manager_id, joining_date, phone, emergency_contact_name,
        emergency_contact_phone, bank_name, bank_account_no, bank_ifsc, photo_url, address
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING *
    `;
        const params = [
            data.employee_code, data.first_name, data.last_name, data.email, data.password_hash, data.role_id, data.department_id,
            data.designation, data.reporting_manager_id, data.joining_date, data.phone, data.emergency_contact_name,
            data.emergency_contact_phone, data.bank_name, data.bank_account_no, data.bank_ifsc, data.photo_url, data.address
        ];
        const res = await (0, db_1.query)(sql, params);
        const newEmp = res.rows[0];
        // Seed leave balances in database
        const year = new Date().getFullYear();
        await (0, db_1.query)(`INSERT INTO leave_balances (employee_id, year, sick_leave, casual_leave, earned_leave) VALUES ($1, $2, 12.0, 12.0, 15.0)`, [newEmp.id, year]);
        return newEmp;
    }
};
// ==========================================
// 2. Attendance Repository
// ==========================================
exports.AttendanceRepository = {
    async findByEmployeeIdAndDate(employeeId, date) {
        if (db_1.useMockDb) {
            const record = mock.mockAttendance.find(a => a.employee_id === employeeId && a.date === date);
            return record ? { ...record } : null;
        }
        const sql = `SELECT * FROM attendance WHERE employee_id = $1 AND date = $2`;
        const res = await (0, db_1.query)(sql, [employeeId, date]);
        return res.rows[0] || null;
    },
    async findHistory(employeeId, startDate, endDate) {
        if (db_1.useMockDb) {
            let recs = mock.mockAttendance.filter(a => a.employee_id === employeeId);
            if (startDate)
                recs = recs.filter(a => a.date >= startDate);
            if (endDate)
                recs = recs.filter(a => a.date <= endDate);
            return recs.sort((a, b) => b.date.localeCompare(a.date));
        }
        let sql = `SELECT * FROM attendance WHERE employee_id = $1`;
        const params = [employeeId];
        if (startDate) {
            params.push(startDate);
            sql += ` AND date >= $${params.length}`;
        }
        if (endDate) {
            params.push(endDate);
            sql += ` AND date <= $${params.length}`;
        }
        sql += ` ORDER BY date DESC`;
        const res = await (0, db_1.query)(sql, params);
        return res.rows;
    },
    async findTeamAttendance(managerId, date) {
        if (db_1.useMockDb) {
            const teamEmployees = mock.mockEmployees.filter(e => e.reporting_manager_id === managerId);
            return teamEmployees.map(emp => {
                const att = mock.mockAttendance.find(a => a.employee_id === emp.id && a.date === date);
                return {
                    employee_id: emp.id,
                    first_name: emp.first_name,
                    last_name: emp.last_name,
                    employee_code: emp.employee_code,
                    designation: emp.designation,
                    date,
                    status: att?.status || 'Absent',
                    check_in: att?.check_in || null,
                    check_out: att?.check_out || null
                };
            });
        }
        const sql = `
      SELECT e.id as employee_id, e.first_name, e.last_name, e.employee_code, e.designation,
             $2 as date, COALESCE(a.status, 'Absent') as status, a.check_in, a.check_out
      FROM employees e
      LEFT JOIN attendance a ON e.id = a.employee_id AND a.date = $2
      WHERE e.reporting_manager_id = $1
      ORDER BY e.employee_code ASC
    `;
        const res = await (0, db_1.query)(sql, [managerId, date]);
        return res.rows;
    },
    async findAllForDate(date, filters) {
        if (db_1.useMockDb) {
            let emps = [...mock.mockEmployees];
            if (filters?.departmentId) {
                emps = emps.filter(e => e.department_id === Number(filters.departmentId));
            }
            if (filters?.employeeIdOrCode) {
                const val = filters.employeeIdOrCode.toLowerCase();
                emps = emps.filter(e => e.id === val || e.employee_code.toLowerCase().includes(val) || `${e.first_name} ${e.last_name}`.toLowerCase().includes(val));
            }
            return emps.map(emp => {
                const att = mock.mockAttendance.find(a => a.employee_id === emp.id && a.date === date);
                const dept = mock.mockDepartments.find(d => d.id === emp.department_id)?.name || null;
                return {
                    employee_id: emp.id,
                    first_name: emp.first_name,
                    last_name: emp.last_name,
                    employee_code: emp.employee_code,
                    department_name: dept,
                    designation: emp.designation,
                    date,
                    status: att?.status || 'Absent',
                    check_in: att?.check_in || null,
                    check_out: att?.check_out || null
                };
            });
        }
        let sql = `
      SELECT e.id as employee_id, e.first_name, e.last_name, e.employee_code, d.name as department_name, e.designation,
             $1 as date, COALESCE(a.status, 'Absent') as status, a.check_in, a.check_out
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN attendance a ON e.id = a.employee_id AND a.date = $1
      WHERE 1=1
    `;
        const params = [date];
        if (filters?.departmentId) {
            params.push(filters.departmentId);
            sql += ` AND e.department_id = $${params.length}`;
        }
        if (filters?.employeeIdOrCode) {
            params.push(`%${filters.employeeIdOrCode}%`);
            sql += ` AND (e.employee_code ILIKE $${params.length} OR CONCAT(e.first_name, ' ', e.last_name) ILIKE $${params.length})`;
        }
        sql += ` ORDER BY e.employee_code ASC`;
        const res = await (0, db_1.query)(sql, params);
        return res.rows;
    },
    async upsert(data) {
        if (db_1.useMockDb) {
            const idx = mock.mockAttendance.findIndex(a => a.employee_id === data.employee_id && a.date === data.date);
            if (idx !== -1) {
                mock.mockAttendance[idx] = {
                    ...mock.mockAttendance[idx],
                    status: data.status,
                    check_in: data.check_in !== undefined ? data.check_in : mock.mockAttendance[idx].check_in,
                    check_out: data.check_out !== undefined ? data.check_out : mock.mockAttendance[idx].check_out,
                    updated_at: new Date().toISOString()
                };
                return { ...mock.mockAttendance[idx] };
            }
            else {
                const newAtt = {
                    id: mock.mockAttendance.length + 1,
                    employee_id: data.employee_id,
                    date: data.date,
                    status: data.status,
                    check_in: data.check_in || null,
                    check_out: data.check_out || null,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                mock.mockAttendance.push(newAtt);
                return newAtt;
            }
        }
        const sql = `
      INSERT INTO attendance (employee_id, date, status, check_in, check_out, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      ON CONFLICT (employee_id, date) DO UPDATE 
      SET status = EXCLUDED.status,
          check_in = COALESCE(EXCLUDED.check_in, attendance.check_in),
          check_out = COALESCE(EXCLUDED.check_out, attendance.check_out),
          updated_at = NOW()
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [data.employee_id, data.date, data.status, data.check_in || null, data.check_out || null]);
        return res.rows[0];
    },
    async bulkMark(records) {
        if (db_1.useMockDb) {
            for (const rec of records) {
                await this.upsert(rec);
            }
            return;
        }
        for (const rec of records) {
            await this.upsert(rec);
        }
    }
};
// ==========================================
// 3. Leave Repository
// ==========================================
exports.LeaveRepository = {
    async getBalances(employeeId, year) {
        if (db_1.useMockDb) {
            const bal = mock.mockLeaveBalances.find(b => b.employee_id === employeeId && b.year === year);
            return bal ? { ...bal } : null;
        }
        const sql = `SELECT * FROM leave_balances WHERE employee_id = $1 AND year = $2`;
        const res = await (0, db_1.query)(sql, [employeeId, year]);
        return res.rows[0] || null;
    },
    async updateBalances(employeeId, year, balances) {
        if (db_1.useMockDb) {
            const idx = mock.mockLeaveBalances.findIndex(b => b.employee_id === employeeId && b.year === year);
            if (idx !== -1) {
                mock.mockLeaveBalances[idx] = {
                    ...mock.mockLeaveBalances[idx],
                    ...balances
                };
            }
            return;
        }
        const setClauses = [];
        const params = [employeeId, year];
        let index = 3;
        for (const [key, val] of Object.entries(balances)) {
            setClauses.push(`${key} = $${index++}`);
            params.push(val);
        }
        if (setClauses.length === 0)
            return;
        const sql = `
      UPDATE leave_balances 
      SET ${setClauses.join(', ')} 
      WHERE employee_id = $1 AND year = $2
    `;
        await (0, db_1.query)(sql, params);
    },
    async createRequest(data) {
        const id = db_1.useMockDb ? generateId() : undefined;
        if (db_1.useMockDb) {
            const newReq = {
                ...data,
                id: id,
                status: 'Pending',
                approved_by: null,
                remarks: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            mock.mockLeaveRequests.push(newReq);
            return newReq;
        }
        const sql = `
      INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, reason, status)
      VALUES ($1, $2, $3, $4, $5, 'Pending')
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [data.employee_id, data.leave_type, data.start_date, data.end_date, data.reason]);
        return res.rows[0];
    },
    async findRequestById(id) {
        if (db_1.useMockDb) {
            const req = mock.mockLeaveRequests.find(r => r.id === id);
            return req ? { ...req } : null;
        }
        const res = await (0, db_1.query)(`SELECT * FROM leave_requests WHERE id = $1`, [id]);
        return res.rows[0] || null;
    },
    async findRequests(filters) {
        if (db_1.useMockDb) {
            let reqs = [...mock.mockLeaveRequests];
            if (filters?.employeeId) {
                reqs = reqs.filter(r => r.employee_id === filters.employeeId);
            }
            if (filters?.status) {
                reqs = reqs.filter(r => r.status === filters.status);
            }
            if (filters?.managerId) {
                const subordinates = mock.mockEmployees.filter(e => e.reporting_manager_id === filters.managerId).map(e => e.id);
                reqs = reqs.filter(r => subordinates.includes(r.employee_id));
            }
            return reqs.map(r => {
                const emp = mock.mockEmployees.find(e => e.id === r.employee_id);
                return {
                    ...r,
                    employee_name: emp ? `${emp.first_name} ${emp.last_name}` : 'Unknown',
                    employee_code: emp ? emp.employee_code : ''
                };
            }).sort((a, b) => b.created_at.localeCompare(a.created_at));
        }
        let sql = `
      SELECT lr.*, CONCAT(e.first_name, ' ', e.last_name) as employee_name, e.employee_code
      FROM leave_requests lr
      LEFT JOIN employees e ON lr.employee_id = e.id
      WHERE 1=1
    `;
        const params = [];
        if (filters?.employeeId) {
            params.push(filters.employeeId);
            sql += ` AND lr.employee_id = $${params.length}`;
        }
        if (filters?.status) {
            params.push(filters.status);
            sql += ` AND lr.status = $${params.length}`;
        }
        if (filters?.managerId) {
            params.push(filters.managerId);
            sql += ` AND e.reporting_manager_id = $${params.length}`;
        }
        sql += ` ORDER BY lr.created_at DESC`;
        const res = await (0, db_1.query)(sql, params);
        return res.rows;
    },
    async updateRequestStatus(id, status, approvedBy, remarks) {
        if (db_1.useMockDb) {
            const idx = mock.mockLeaveRequests.findIndex(r => r.id === id);
            if (idx === -1)
                return null;
            mock.mockLeaveRequests[idx] = {
                ...mock.mockLeaveRequests[idx],
                status,
                approved_by: approvedBy,
                remarks,
                updated_at: new Date().toISOString()
            };
            return { ...mock.mockLeaveRequests[idx] };
        }
        const sql = `
      UPDATE leave_requests 
      SET status = $2, approved_by = $3, remarks = $4, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [id, status, approvedBy, remarks]);
        return res.rows[0] || null;
    },
    async deletePendingRequest(id) {
        if (db_1.useMockDb) {
            const idx = mock.mockLeaveRequests.findIndex(r => r.id === id && r.status === 'Pending');
            if (idx === -1)
                return false;
            mock.mockLeaveRequests.splice(idx, 1);
            return true;
        }
        const res = await (0, db_1.query)(`DELETE FROM leave_requests WHERE id = $1 AND status = 'Pending'`, [id]);
        return (res.rowCount ?? 0) > 0;
    }
};
// ==========================================
// 4. Payroll Repository
// ==========================================
exports.PayrollRepository = {
    async getOrCreateCycle(month, year) {
        if (db_1.useMockDb) {
            let cycle = mock.mockPayrollCycles.find(c => c.month === month && c.year === year);
            if (!cycle) {
                cycle = {
                    id: mock.mockPayrollCycles.length + 1,
                    month,
                    year,
                    is_locked: false,
                    locked_at: null,
                    locked_by: null
                };
                mock.mockPayrollCycles.push(cycle);
            }
            return { ...cycle };
        }
        const findSql = `SELECT * FROM payroll_cycles WHERE month = $1 AND year = $2`;
        let res = await (0, db_1.query)(findSql, [month, year]);
        if (res.rows.length > 0)
            return res.rows[0];
        const insertSql = `
      INSERT INTO payroll_cycles (month, year, is_locked) 
      VALUES ($1, $2, FALSE) 
      RETURNING *
    `;
        res = await (0, db_1.query)(insertSql, [month, year]);
        return res.rows[0];
    },
    async getCycles() {
        if (db_1.useMockDb) {
            return [...mock.mockPayrollCycles].sort((a, b) => b.year - a.year || b.month - a.month);
        }
        const res = await (0, db_1.query)(`SELECT * FROM payroll_cycles ORDER BY year DESC, month DESC`);
        return res.rows;
    },
    async lockCycle(id, lockedBy) {
        if (db_1.useMockDb) {
            const idx = mock.mockPayrollCycles.findIndex(c => c.id === id);
            if (idx === -1)
                return null;
            mock.mockPayrollCycles[idx] = {
                ...mock.mockPayrollCycles[idx],
                is_locked: true,
                locked_at: new Date().toISOString(),
                locked_by: lockedBy
            };
            return { ...mock.mockPayrollCycles[idx] };
        }
        const sql = `
      UPDATE payroll_cycles 
      SET is_locked = TRUE, locked_at = NOW(), locked_by = $2 
      WHERE id = $1
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [id, lockedBy]);
        return res.rows[0] || null;
    },
    async getRecordsByCycle(cycleId) {
        if (db_1.useMockDb) {
            const recs = mock.mockPayrollRecords.filter(r => r.payroll_cycle_id === cycleId);
            return recs.map(r => {
                const emp = mock.mockEmployees.find(e => e.id === r.employee_id);
                return {
                    ...r,
                    first_name: emp ? emp.first_name : '',
                    last_name: emp ? emp.last_name : '',
                    employee_code: emp ? emp.employee_code : '',
                    designation: emp ? emp.designation : ''
                };
            });
        }
        const sql = `
      SELECT pr.*, e.first_name, e.last_name, e.employee_code, e.designation
      FROM payroll_records pr
      LEFT JOIN employees e ON pr.employee_id = e.id
      WHERE pr.payroll_cycle_id = $1
    `;
        const res = await (0, db_1.query)(sql, [cycleId]);
        return res.rows;
    },
    async getRecordByEmployeeAndCycle(employeeId, cycleId) {
        if (db_1.useMockDb) {
            const record = mock.mockPayrollRecords.find(r => r.employee_id === employeeId && r.payroll_cycle_id === cycleId);
            if (!record)
                return null;
            const emp = mock.mockEmployees.find(e => e.id === employeeId);
            const cycle = mock.mockPayrollCycles.find(c => c.id === cycleId);
            return {
                ...record,
                first_name: emp ? emp.first_name : '',
                last_name: emp ? emp.last_name : '',
                employee_code: emp ? emp.employee_code : '',
                designation: emp ? emp.designation : '',
                bank_name: emp ? emp.bank_name : '',
                bank_account_no: emp ? emp.bank_account_no : '',
                bank_ifsc: emp ? emp.bank_ifsc : '',
                joining_date: emp ? emp.joining_date : '',
                month: cycle ? cycle.month : 0,
                year: cycle ? cycle.year : 0
            };
        }
        const sql = `
      SELECT pr.*, e.first_name, e.last_name, e.employee_code, e.designation,
             e.bank_name, e.bank_account_no, e.bank_ifsc, e.joining_date,
             pc.month, pc.year
      FROM payroll_records pr
      LEFT JOIN employees e ON pr.employee_id = e.id
      LEFT JOIN payroll_cycles pc ON pr.payroll_cycle_id = pc.id
      WHERE pr.employee_id = $1 AND pr.payroll_cycle_id = $2
    `;
        const res = await (0, db_1.query)(sql, [employeeId, cycleId]);
        return res.rows[0] || null;
    },
    async upsertRecord(data) {
        if (db_1.useMockDb) {
            const idx = mock.mockPayrollRecords.findIndex(r => r.employee_id === data.employee_id && r.payroll_cycle_id === data.payroll_cycle_id);
            if (idx !== -1) {
                mock.mockPayrollRecords[idx] = {
                    ...mock.mockPayrollRecords[idx],
                    basic_salary: data.basic_salary,
                    hra: data.hra,
                    allowances: data.allowances,
                    bonus: data.bonus,
                    pf: data.pf,
                    tax: data.tax,
                    other_deductions: data.other_deductions,
                    net_salary: data.net_salary,
                    status: data.status,
                    released_at: data.released_at
                };
                return { ...mock.mockPayrollRecords[idx] };
            }
            else {
                const newRecord = {
                    id: generateId(),
                    ...data
                };
                mock.mockPayrollRecords.push(newRecord);
                return newRecord;
            }
        }
        const sql = `
      INSERT INTO payroll_records (
        employee_id, payroll_cycle_id, basic_salary, hra, allowances, bonus, pf, tax, other_deductions, net_salary, status, released_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (employee_id, payroll_cycle_id) DO UPDATE
      SET basic_salary = EXCLUDED.basic_salary,
          hra = EXCLUDED.hra,
          allowances = EXCLUDED.allowances,
          bonus = EXCLUDED.bonus,
          pf = EXCLUDED.pf,
          tax = EXCLUDED.tax,
          other_deductions = EXCLUDED.other_deductions,
          net_salary = EXCLUDED.net_salary,
          status = EXCLUDED.status,
          released_at = COALESCE(EXCLUDED.released_at, payroll_records.released_at)
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [
            data.employee_id, data.payroll_cycle_id, data.basic_salary, data.hra, data.allowances, data.bonus, data.pf, data.tax, data.other_deductions, data.net_salary, data.status, data.released_at
        ]);
        return res.rows[0];
    },
    async releasePayroll(cycleId) {
        if (db_1.useMockDb) {
            mock.mockPayrollRecords.forEach(r => {
                if (r.payroll_cycle_id === cycleId) {
                    r.status = 'Released';
                    r.released_at = new Date().toISOString();
                }
            });
            return;
        }
        await (0, db_1.query)(`UPDATE payroll_records SET status = 'Released', released_at = NOW() WHERE payroll_cycle_id = $1`, [cycleId]);
    }
};
// ==========================================
// 5. Task Repository
// ==========================================
exports.TaskRepository = {
    async create(data) {
        const id = db_1.useMockDb ? generateId() : undefined;
        if (db_1.useMockDb) {
            const newTask = {
                ...data,
                id: id,
                status: 'Not Started',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            mock.mockTasks.push(newTask);
            return newTask;
        }
        const sql = `
      INSERT INTO tasks (title, description, priority, due_date, assigned_to, assigned_by, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, 'Not Started', NOW(), NOW())
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [data.title, data.description, data.priority, data.due_date, data.assigned_to, data.assigned_by]);
        return res.rows[0];
    },
    async findById(id) {
        if (db_1.useMockDb) {
            const task = mock.mockTasks.find(t => t.id === id);
            return task ? { ...task } : null;
        }
        const res = await (0, db_1.query)(`SELECT * FROM tasks WHERE id = $1`, [id]);
        return res.rows[0] || null;
    },
    async findAll(filters) {
        if (db_1.useMockDb) {
            let tasks = [...mock.mockTasks];
            if (filters?.assignedTo) {
                tasks = tasks.filter(t => t.assigned_to === filters.assignedTo);
            }
            if (filters?.assignedBy) {
                tasks = tasks.filter(t => t.assigned_by === filters.assignedBy);
            }
            if (filters?.status) {
                tasks = tasks.filter(t => t.status === filters.status);
            }
            return tasks.map(t => {
                const toEmp = mock.mockEmployees.find(e => e.id === t.assigned_to);
                const byEmp = mock.mockEmployees.find(e => e.id === t.assigned_by);
                return {
                    ...t,
                    assigned_to_name: toEmp ? `${toEmp.first_name} ${toEmp.last_name}` : 'Unknown',
                    assigned_by_name: byEmp ? `${byEmp.first_name} ${byEmp.last_name}` : 'Unknown'
                };
            }).sort((a, b) => b.created_at.localeCompare(a.created_at));
        }
        let sql = `
      SELECT t.*, 
             CONCAT(e1.first_name, ' ', e1.last_name) as assigned_to_name,
             CONCAT(e2.first_name, ' ', e2.last_name) as assigned_by_name
      FROM tasks t
      LEFT JOIN employees e1 ON t.assigned_to = e1.id
      LEFT JOIN employees e2 ON t.assigned_by = e2.id
      WHERE 1=1
    `;
        const params = [];
        if (filters?.assignedTo) {
            params.push(filters.assignedTo);
            sql += ` AND t.assigned_to = $${params.length}`;
        }
        if (filters?.assignedBy) {
            params.push(filters.assignedBy);
            sql += ` AND t.assigned_by = $${params.length}`;
        }
        if (filters?.status) {
            params.push(filters.status);
            sql += ` AND t.status = $${params.length}`;
        }
        sql += ` ORDER BY t.created_at DESC`;
        const res = await (0, db_1.query)(sql, params);
        return res.rows;
    },
    async updateStatus(id, status) {
        if (db_1.useMockDb) {
            const idx = mock.mockTasks.findIndex(t => t.id === id);
            if (idx === -1)
                return null;
            mock.mockTasks[idx] = {
                ...mock.mockTasks[idx],
                status,
                updated_at: new Date().toISOString()
            };
            return { ...mock.mockTasks[idx] };
        }
        const sql = `
      UPDATE tasks 
      SET status = $2, updated_at = NOW() 
      WHERE id = $1
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [id, status]);
        return res.rows[0] || null;
    },
    async addComment(data) {
        if (db_1.useMockDb) {
            const newComment = {
                id: generateId(),
                ...data,
                created_at: new Date().toISOString()
            };
            mock.mockTaskComments.push(newComment);
            return newComment;
        }
        const sql = `
      INSERT INTO task_comments (task_id, author_id, comment, created_at)
      VALUES ($1, $2, $3, NOW())
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [data.task_id, data.author_id, data.comment]);
        return res.rows[0];
    },
    async getComments(taskId) {
        if (db_1.useMockDb) {
            const comms = mock.mockTaskComments.filter(c => c.task_id === taskId);
            return comms.map(c => {
                const author = mock.mockEmployees.find(e => e.id === c.author_id);
                return {
                    ...c,
                    author_name: author ? `${author.first_name} ${author.last_name}` : 'Unknown',
                    author_photo: author ? author.photo_url : null
                };
            }).sort((a, b) => a.created_at.localeCompare(b.created_at));
        }
        const sql = `
      SELECT tc.*, CONCAT(e.first_name, ' ', e.last_name) as author_name, e.photo_url as author_photo
      FROM task_comments tc
      LEFT JOIN employees e ON tc.author_id = e.id
      WHERE tc.task_id = $1
      ORDER BY tc.created_at ASC
    `;
        const res = await (0, db_1.query)(sql, [taskId]);
        return res.rows;
    }
};
// ==========================================
// 6. Holiday Repository
// ==========================================
exports.HolidayRepository = {
    async getByYear(year) {
        if (db_1.useMockDb) {
            return mock.mockHolidays.filter(h => h.year === year).sort((a, b) => a.date.localeCompare(b.date));
        }
        const res = await (0, db_1.query)(`SELECT * FROM holidays WHERE year = $1 ORDER BY date ASC`, [year]);
        return res.rows;
    },
    async saveBulk(holidays) {
        if (db_1.useMockDb) {
            holidays.forEach(h => {
                const exists = mock.mockHolidays.some(mh => mh.date === h.date);
                if (!exists) {
                    mock.mockHolidays.push({
                        id: mock.mockHolidays.length + 1,
                        ...h,
                        created_at: new Date().toISOString()
                    });
                }
            });
            return;
        }
        for (const h of holidays) {
            const sql = `
        INSERT INTO holidays (name, date, type, year, created_at)
        VALUES ($1, $2, $3, $4, NOW())
        ON CONFLICT (date) DO NOTHING
      `;
            await (0, db_1.query)(sql, [h.name, h.date, h.type, h.year]);
        }
    },
    async createCustom(data) {
        if (db_1.useMockDb) {
            const newHoliday = {
                id: mock.mockHolidays.length + 1,
                ...data,
                type: 'Company',
                created_at: new Date().toISOString()
            };
            mock.mockHolidays.push(newHoliday);
            return newHoliday;
        }
        const sql = `
      INSERT INTO holidays (name, date, type, year, created_at)
      VALUES ($1, $2, 'Company', $3, NOW())
      ON CONFLICT (date) DO UPDATE 
      SET name = EXCLUDED.name, type = 'Company'
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [data.name, data.date, data.year]);
        return res.rows[0];
    },
    async deleteCustom(id) {
        if (db_1.useMockDb) {
            const idx = mock.mockHolidays.findIndex(h => h.id === id && h.type === 'Company');
            if (idx === -1)
                return false;
            mock.mockHolidays.splice(idx, 1);
            return true;
        }
        const res = await (0, db_1.query)(`DELETE FROM holidays WHERE id = $1 AND type = 'Company'`, [id]);
        return (res.rowCount ?? 0) > 0;
    }
};
// ==========================================
// 7. Announcement Repository
// ==========================================
exports.AnnouncementRepository = {
    async create(data) {
        if (db_1.useMockDb) {
            const newAnn = {
                id: generateId(),
                ...data,
                created_at: new Date().toISOString()
            };
            mock.mockAnnouncements.push(newAnn);
            return newAnn;
        }
        const sql = `
      INSERT INTO announcements (title, description, publish_date, expiry_date, created_by, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *
    `;
        const res = await (0, db_1.query)(sql, [data.title, data.description, data.publish_date, data.expiry_date, data.created_by]);
        return res.rows[0];
    },
    async findAll() {
        if (db_1.useMockDb) {
            return [...mock.mockAnnouncements].map(a => {
                const creator = mock.mockEmployees.find(e => e.id === a.created_by);
                return {
                    ...a,
                    creator_name: creator ? `${creator.first_name} ${creator.last_name}` : 'System'
                };
            }).sort((a, b) => b.created_at.localeCompare(a.created_at));
        }
        const sql = `
      SELECT a.*, CONCAT(e.first_name, ' ', e.last_name) as creator_name
      FROM announcements a
      LEFT JOIN employees e ON a.created_by = e.id
      ORDER BY a.created_at DESC
    `;
        const res = await (0, db_1.query)(sql);
        return res.rows;
    }
};
// ==========================================
// 8. Audit Log Repository
// ==========================================
exports.AuditLogRepository = {
    async log(data) {
        const prevStr = data.previous_value ? JSON.stringify(data.previous_value) : null;
        const newStr = data.new_value ? JSON.stringify(data.new_value) : null;
        if (db_1.useMockDb) {
            mock.mockAuditLogs.push({
                id: mock.mockAuditLogs.length + 1,
                user_id: data.user_id,
                action: data.action,
                details: data.details,
                ip_address: data.ip_address || null,
                previous_value: data.previous_value || null,
                new_value: data.new_value || null,
                created_at: new Date().toISOString()
            });
            return;
        }
        const sql = `
      INSERT INTO audit_logs (user_id, action, details, ip_address, previous_value, new_value, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
    `;
        await (0, db_1.query)(sql, [
            data.user_id, data.action, data.details, data.ip_address || null, prevStr, newStr
        ]);
    },
    async findAll() {
        if (db_1.useMockDb) {
            return [...mock.mockAuditLogs].map(l => {
                const emp = mock.mockEmployees.find(e => e.id === l.user_id);
                return {
                    ...l,
                    user_name: emp ? `${emp.first_name} ${emp.last_name}` : 'System'
                };
            }).sort((a, b) => b.created_at.localeCompare(a.created_at));
        }
        const sql = `
      SELECT al.*, CONCAT(e.first_name, ' ', e.last_name) as user_name
      FROM audit_logs al
      LEFT JOIN employees e ON al.user_id = e.id
      ORDER BY al.created_at DESC
      LIMIT 200
    `;
        const res = await (0, db_1.query)(sql);
        return res.rows;
    }
};
