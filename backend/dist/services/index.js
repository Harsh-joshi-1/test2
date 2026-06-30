"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditService = exports.DirectoryService = exports.AnnouncementService = exports.HolidayService = exports.TaskService = exports.PayrollService = exports.LeaveService = exports.AttendanceService = exports.AuthService = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const node_fetch_1 = __importDefault(require("node-fetch"));
const repositories_1 = require("../repositories");
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'another_super_secret_refresh_key';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '15m';
const JWT_REFRESH_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '7d';
const generateTokens = (employee) => {
    const accessToken = jsonwebtoken_1.default.sign({ id: employee.id, email: employee.email, role_id: employee.role_id }, JWT_SECRET, { expiresIn: JWT_EXPIRE });
    const refreshToken = jsonwebtoken_1.default.sign({ id: employee.id }, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRE });
    return { accessToken, refreshToken };
};
// ==========================================
// 1. Auth Service
// ==========================================
exports.AuthService = {
    async login(email, password_raw, ip) {
        const emp = await repositories_1.EmployeeRepository.findByEmail(email);
        if (!emp)
            throw new Error('Invalid credentials');
        const isValid = await bcryptjs_1.default.compare(password_raw, emp.password_hash);
        if (!isValid)
            throw new Error('Invalid credentials');
        const { accessToken, refreshToken } = generateTokens(emp);
        await repositories_1.EmployeeRepository.update(emp.id, { refresh_token: refreshToken });
        await repositories_1.AuditLogRepository.log({
            user_id: emp.id,
            action: 'LOGIN',
            details: `Employee ${emp.employee_code} logged in.`,
            ip_address: ip
        });
        return {
            accessToken,
            refreshToken,
            user: {
                id: emp.id,
                employee_code: emp.employee_code,
                first_name: emp.first_name,
                last_name: emp.last_name,
                email: emp.email,
                role_id: emp.role_id,
                designation: emp.designation,
                photo_url: emp.photo_url
            }
        };
    },
    async refresh(token) {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_REFRESH_SECRET);
        const emp = await repositories_1.EmployeeRepository.findById(decoded.id);
        if (!emp || emp.refresh_token !== token) {
            throw new Error('Invalid refresh token');
        }
        const tokens = generateTokens(emp);
        await repositories_1.EmployeeRepository.update(emp.id, { refresh_token: tokens.refreshToken });
        return tokens;
    },
    async requestPasswordReset(email) {
        const emp = await repositories_1.EmployeeRepository.findByEmail(email);
        if (!emp)
            throw new Error('No employee account found with this email');
        const resetToken = jsonwebtoken_1.default.sign({ id: emp.id }, JWT_SECRET, { expiresIn: '15m' });
        return resetToken;
    },
    async resetPassword(token, newPassword_raw, ip) {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        const emp = await repositories_1.EmployeeRepository.findById(decoded.id);
        if (!emp)
            throw new Error('Employee not found');
        const password_hash = await bcryptjs_1.default.hash(newPassword_raw, 10);
        await repositories_1.EmployeeRepository.update(emp.id, { password_hash });
        await repositories_1.AuditLogRepository.log({
            user_id: emp.id,
            action: 'RESET_PASSWORD',
            details: `Password reset successfully.`,
            ip_address: ip
        });
    }
};
// ==========================================
// 2. Attendance Service
// ==========================================
exports.AttendanceService = {
    async getMyHistory(employeeId, startDate, endDate) {
        return repositories_1.AttendanceRepository.findHistory(employeeId, startDate, endDate);
    },
    async getTeamAttendance(managerId, date) {
        return repositories_1.AttendanceRepository.findTeamAttendance(managerId, date);
    },
    async getAllAttendance(date, departmentId, search) {
        return repositories_1.AttendanceRepository.findAllForDate(date, { departmentId, employeeIdOrCode: search });
    },
    async correctAttendance(operatorId, data, ip) {
        const prev = await repositories_1.AttendanceRepository.findByEmployeeIdAndDate(data.employeeId, data.date);
        const updated = await repositories_1.AttendanceRepository.upsert({
            employee_id: data.employeeId,
            date: data.date,
            status: data.status,
            check_in: data.checkIn,
            check_out: data.checkOut
        });
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'ATTENDANCE_CORRECTION',
            details: `Attendance for employee ${data.employeeId} on ${data.date} corrected to ${data.status}.`,
            ip_address: ip,
            previous_value: prev,
            new_value: updated
        });
        return updated;
    },
    async bulkMarkAttendance(operatorId, records, ip) {
        await repositories_1.AttendanceRepository.bulkMark(records);
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'BULK_ATTENDANCE_MARK',
            details: `Bulk marked ${records.length} attendance records.`,
            ip_address: ip
        });
    }
};
// ==========================================
// 3. Leave Service
// ==========================================
exports.LeaveService = {
    async getBalances(employeeId, year) {
        return repositories_1.LeaveRepository.getBalances(employeeId, year);
    },
    async applyLeave(employeeId, data, ip) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        const year = start.getFullYear();
        const balance = await repositories_1.LeaveRepository.getBalances(employeeId, year);
        if (!balance)
            throw new Error('No leave balances found for current year');
        let key;
        if (data.leaveType === 'Sick')
            key = 'sick_leave';
        else if (data.leaveType === 'Casual')
            key = 'casual_leave';
        else if (data.leaveType === 'Earned')
            key = 'earned_leave';
        else
            throw new Error('Invalid leave type');
        if (balance[key] < diffDays) {
            throw new Error(`Insufficient leave balance. Remaining: ${balance[key]}, Requested: ${diffDays}`);
        }
        const request = await repositories_1.LeaveRepository.createRequest({
            employee_id: employeeId,
            leave_type: data.leaveType,
            start_date: data.startDate,
            end_date: data.endDate,
            reason: data.reason
        });
        await repositories_1.AuditLogRepository.log({
            user_id: employeeId,
            action: 'APPLY_LEAVE',
            details: `Applied for ${diffDays} days of ${data.leaveType} leave.`,
            ip_address: ip
        });
        return request;
    },
    async cancelLeave(employeeId, requestId, ip) {
        const req = await repositories_1.LeaveRepository.findRequestById(requestId);
        if (!req)
            throw new Error('Leave request not found');
        if (req.employee_id !== employeeId)
            throw new Error('Not authorized to cancel this request');
        if (req.status !== 'Pending')
            throw new Error('Can only cancel pending leave requests');
        const deleted = await repositories_1.LeaveRepository.deletePendingRequest(requestId);
        if (!deleted)
            throw new Error('Failed to cancel request');
        await repositories_1.AuditLogRepository.log({
            user_id: employeeId,
            action: 'CANCEL_LEAVE',
            details: `Cancelled pending leave request ID ${requestId}.`,
            ip_address: ip
        });
    },
    async getMyRequests(employeeId) {
        return repositories_1.LeaveRepository.findRequests({ employeeId });
    },
    async getTeamRequests(managerId) {
        return repositories_1.LeaveRepository.findRequests({ managerId });
    },
    async getAllRequests() {
        return repositories_1.LeaveRepository.findRequests();
    },
    async processLeave(managerId, requestId, status, remarks, ip) {
        const request = await repositories_1.LeaveRepository.findRequestById(requestId);
        if (!request)
            throw new Error('Leave request not found');
        if (request.status !== 'Pending')
            throw new Error('Leave request is already processed');
        const updated = await repositories_1.LeaveRepository.updateRequestStatus(requestId, status, managerId, remarks);
        if (status === 'Approved') {
            const start = new Date(request.start_date);
            const end = new Date(request.end_date);
            const diffTime = Math.abs(end.getTime() - start.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            const year = start.getFullYear();
            const balance = await repositories_1.LeaveRepository.getBalances(request.employee_id, year);
            if (balance) {
                let key;
                if (request.leave_type === 'Sick')
                    key = 'sick_leave';
                else if (request.leave_type === 'Casual')
                    key = 'casual_leave';
                else
                    key = 'earned_leave';
                const newBal = Math.max(0, balance[key] - diffDays);
                await repositories_1.LeaveRepository.updateBalances(request.employee_id, year, { [key]: newBal });
                // Auto mark attendance as Leave
                const dates = [];
                for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                    dates.push(d.toISOString().split('T')[0]);
                }
                await repositories_1.AttendanceRepository.bulkMark(dates.map(date => ({
                    employee_id: request.employee_id,
                    date,
                    status: 'Leave'
                })));
            }
        }
        await repositories_1.AuditLogRepository.log({
            user_id: managerId,
            action: `LEAVE_${status.toUpperCase()}`,
            details: `Processed leave request ID ${requestId} as ${status}.`,
            ip_address: ip,
            previous_value: request,
            new_value: updated
        });
        return updated;
    }
};
// ==========================================
// 4. Payroll Service
// ==========================================
exports.PayrollService = {
    async getCycles() {
        return repositories_1.PayrollRepository.getCycles();
    },
    async getRecords(cycleId) {
        return repositories_1.PayrollRepository.getRecordsByCycle(cycleId);
    },
    async getMyPayslip(employeeId, cycleId) {
        const slip = await repositories_1.PayrollRepository.getRecordByEmployeeAndCycle(employeeId, cycleId);
        if (!slip)
            throw new Error('Payslip not found');
        if (slip.status !== 'Released')
            throw new Error('Payslip not yet released');
        return slip;
    },
    async uploadPayrollData(operatorId, month, year, records, ip) {
        const cycle = await repositories_1.PayrollRepository.getOrCreateCycle(month, year);
        if (cycle.is_locked)
            throw new Error('Payroll cycle is locked');
        for (const rec of records) {
            const basic = Number(rec.basic_salary || 0);
            const hra = Number(rec.hra || 0);
            const allow = Number(rec.allowances || 0);
            const bonus = Number(rec.bonus || 0);
            const pf = Number(rec.pf || 0);
            const tax = Number(rec.tax || 0);
            const deduct = Number(rec.other_deductions || 0);
            const net = (basic + hra + allow + bonus) - (pf + tax + deduct);
            await repositories_1.PayrollRepository.upsertRecord({
                employee_id: rec.employee_id,
                payroll_cycle_id: cycle.id,
                basic_salary: basic,
                hra,
                allowances: allow,
                bonus,
                pf,
                tax,
                other_deductions: deduct,
                net_salary: net,
                status: 'Draft',
                released_at: null
            });
        }
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'UPLOAD_PAYROLL',
            details: `Uploaded payroll data for cycle ${month}/${year}.`,
            ip_address: ip
        });
    },
    async lockPayrollCycle(operatorId, cycleId, ip) {
        const locked = await repositories_1.PayrollRepository.lockCycle(cycleId, operatorId);
        if (!locked)
            throw new Error('Cycle not found');
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'LOCK_PAYROLL',
            details: `Locked payroll cycle ID ${cycleId}.`,
            ip_address: ip
        });
        return locked;
    },
    async releasePayslips(operatorId, cycleId, ip) {
        await repositories_1.PayrollRepository.releasePayroll(cycleId);
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'RELEASE_PAYSLIPS',
            details: `Released payslips for cycle ID ${cycleId}.`,
            ip_address: ip
        });
    }
};
// ==========================================
// 5. Tasks Service
// ==========================================
exports.TaskService = {
    async createTask(managerId, data, ip) {
        const task = await repositories_1.TaskRepository.create({
            title: data.title,
            description: data.description,
            priority: data.priority,
            due_date: data.dueDate,
            assigned_to: data.assignedTo,
            assigned_by: managerId
        });
        await repositories_1.AuditLogRepository.log({
            user_id: managerId,
            action: 'CREATE_TASK',
            details: `Assigned task "${data.title}" to ${data.assignedTo}.`,
            ip_address: ip
        });
        return task;
    },
    async getMyTasks(employeeId) {
        return repositories_1.TaskRepository.findAll({ assignedTo: employeeId });
    },
    async getAssignedTasks(managerId) {
        return repositories_1.TaskRepository.findAll({ assignedBy: managerId });
    },
    async updateTaskStatus(employeeId, taskId, status, ip) {
        const task = await repositories_1.TaskRepository.findById(taskId);
        if (!task)
            throw new Error('Task not found');
        if (task.assigned_to !== employeeId && task.assigned_by !== employeeId) {
            throw new Error('Unauthorized task update');
        }
        const updated = await repositories_1.TaskRepository.updateStatus(taskId, status);
        await repositories_1.AuditLogRepository.log({
            user_id: employeeId,
            action: 'TASK_STATUS_UPDATE',
            details: `Task ID ${taskId} status set to ${status}.`,
            ip_address: ip,
            previous_value: task,
            new_value: updated
        });
        return updated;
    },
    async getComments(taskId) {
        return repositories_1.TaskRepository.getComments(taskId);
    },
    async addComment(authorId, taskId, comment) {
        return repositories_1.TaskRepository.addComment({
            task_id: taskId,
            author_id: authorId,
            comment
        });
    }
};
// ==========================================
// 6. Holidays Service
// ==========================================
exports.HolidayService = {
    async getHolidays(year) {
        let dbHolidays = await repositories_1.HolidayRepository.getByYear(year);
        const hasPublic = dbHolidays.some(h => h.type === 'Public');
        if (!hasPublic) {
            try {
                console.log(`[Holidays] Pulling Indian public holidays for ${year}...`);
                const res = await (0, node_fetch_1.default)(`https://date.nager.at/api/v3/PublicHolidays/${year}/IN`);
                if (res.ok) {
                    const apiHolidays = await res.json();
                    const mapped = apiHolidays.map((h) => ({
                        name: h.localName || h.name,
                        date: h.date,
                        type: 'Public',
                        year
                    }));
                    await repositories_1.HolidayRepository.saveBulk(mapped);
                    dbHolidays = await repositories_1.HolidayRepository.getByYear(year);
                }
            }
            catch (err) {
                console.error('[Holidays] API error, loading local cache.', err.message);
            }
        }
        return dbHolidays;
    },
    async createCompanyHoliday(operatorId, name, date, ip) {
        const year = new Date(date).getFullYear();
        const holiday = await repositories_1.HolidayRepository.createCustom({ name, date, year });
        // Mark attendance as Holiday
        const emps = await repositories_1.EmployeeRepository.findAll();
        await repositories_1.AttendanceRepository.bulkMark(emps.map(e => ({
            employee_id: e.id,
            date,
            status: 'Holiday'
        })));
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'CREATE_HOLIDAY',
            details: `Created holiday ${name} on ${date}`,
            ip_address: ip
        });
        return holiday;
    },
    async deleteCompanyHoliday(operatorId, id, ip) {
        const deleted = await repositories_1.HolidayRepository.deleteCustom(id);
        if (!deleted)
            throw new Error('Company holiday not found');
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'DELETE_HOLIDAY',
            details: `Deleted holiday ID ${id}`,
            ip_address: ip
        });
    }
};
// ==========================================
// 7. Announcements Service
// ==========================================
exports.AnnouncementService = {
    async getAnnouncements() {
        return repositories_1.AnnouncementRepository.findAll();
    },
    async createAnnouncement(operatorId, data, ip) {
        const ann = await repositories_1.AnnouncementRepository.create({
            title: data.title,
            description: data.description,
            publish_date: data.publishDate,
            expiry_date: data.expiryDate,
            created_by: operatorId
        });
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'CREATE_ANNOUNCEMENT',
            details: `Published announcement: "${data.title}"`,
            ip_address: ip
        });
        return ann;
    }
};
// ==========================================
// 8. Directory Service
// ==========================================
exports.DirectoryService = {
    async searchEmployees(filters) {
        return repositories_1.EmployeeRepository.findAll(filters);
    },
    async registerEmployee(operatorId, data, ip) {
        const exists = await repositories_1.EmployeeRepository.findByEmail(data.email);
        if (exists)
            throw new Error('An employee with this email already exists');
        const password_hash = await bcryptjs_1.default.hash(data.password, 10);
        const newEmp = await repositories_1.EmployeeRepository.create({
            employee_code: data.employee_code,
            first_name: data.first_name,
            last_name: data.last_name,
            email: data.email,
            password_hash,
            role_id: Number(data.role_id),
            department_id: data.department_id ? Number(data.department_id) : null,
            designation: data.designation,
            reporting_manager_id: data.reporting_manager_id || null,
            joining_date: data.joining_date,
            phone: data.phone,
            emergency_contact_name: data.emergency_contact_name || '',
            emergency_contact_phone: data.emergency_contact_phone || '',
            bank_name: data.bank_name || '',
            bank_account_no: data.bank_account_no || '',
            bank_ifsc: data.bank_ifsc || '',
            photo_url: data.photo_url || null,
            address: data.address || ''
        });
        await repositories_1.AuditLogRepository.log({
            user_id: operatorId,
            action: 'REGISTER_EMPLOYEE',
            details: `Registered employee ${data.first_name} ${data.last_name} (${data.employee_code}).`,
            ip_address: ip
        });
        return newEmp;
    }
};
// ==========================================
// 9. Audit Service
// ==========================================
exports.AuditService = {
    async getLogs() {
        return repositories_1.AuditLogRepository.findAll();
    }
};
