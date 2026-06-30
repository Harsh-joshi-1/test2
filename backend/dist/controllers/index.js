"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogController = exports.AnnouncementController = exports.DirectoryController = exports.TaskController = exports.PayrollController = exports.HolidayController = exports.LeaveController = exports.AttendanceController = exports.AuthController = void 0;
const services_1 = require("../services");
const repositories_1 = require("../repositories");
// Helper to standardise responses
const sendSuccess = (res, message, data = {}, status = 200) => {
    return res.status(status).json({
        success: true,
        message,
        data
    });
};
const sendError = (res, message, errors = [], status = 500) => {
    return res.status(status).json({
        success: false,
        message,
        errors
    });
};
// ==========================================
// 1. Auth Controller
// ==========================================
exports.AuthController = {
    async login(req, res) {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return sendError(res, 'Email and password are required', [], 400);
            }
            const data = await services_1.AuthService.login(email, password, req.ip);
            return sendSuccess(res, 'Login successful', data);
        }
        catch (err) {
            return sendError(res, err.message, [], 401);
        }
    },
    async refreshToken(req, res) {
        try {
            const { token } = req.body;
            if (!token) {
                return sendError(res, 'Refresh token is required', [], 400);
            }
            const tokens = await services_1.AuthService.refresh(token);
            return sendSuccess(res, 'Tokens refreshed successfully', tokens);
        }
        catch (err) {
            return sendError(res, err.message, [], 401);
        }
    },
    async getProfile(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const emp = await repositories_1.EmployeeRepository.findById(req.user.id);
            if (!emp)
                return sendError(res, 'Employee not found', [], 404);
            const { password_hash, refresh_token, ...safe } = emp;
            return sendSuccess(res, 'Profile retrieved successfully', safe);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async updateProfile(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const allowed = ['phone', 'emergency_contact_name', 'emergency_contact_phone', 'bank_name', 'bank_account_no', 'bank_ifsc', 'photo_url', 'address'];
            const updateData = {};
            for (const k of allowed) {
                if (req.body[k] !== undefined)
                    updateData[k] = req.body[k];
            }
            const updated = await repositories_1.EmployeeRepository.update(req.user.id, updateData);
            return sendSuccess(res, 'Profile settings updated successfully', updated);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async forgotPassword(req, res) {
        try {
            const { email } = req.body;
            if (!email)
                return sendError(res, 'Email is required', [], 400);
            const token = await services_1.AuthService.requestPasswordReset(email);
            return sendSuccess(res, 'Reset token generated (Mock Mode)', { token });
        }
        catch (err) {
            return sendError(res, err.message, [], 404);
        }
    },
    async resetPassword(req, res) {
        try {
            const { token, newPassword } = req.body;
            if (!token || !newPassword) {
                return sendError(res, 'Token and new password are required', [], 400);
            }
            await services_1.AuthService.resetPassword(token, newPassword, req.ip);
            return sendSuccess(res, 'Password reset successfully');
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    }
};
// ==========================================
// 2. Attendance Controller
// ==========================================
exports.AttendanceController = {
    async getMyHistory(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { startDate, endDate } = req.query;
            const history = await services_1.AttendanceService.getMyHistory(req.user.id, startDate, endDate);
            return sendSuccess(res, 'Attendance history retrieved', history);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getTeamAttendance(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const date = req.query.date || new Date().toISOString().split('T')[0];
            const records = await services_1.AttendanceService.getTeamAttendance(req.user.id, date);
            return sendSuccess(res, 'Team attendance retrieved', records);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getAllAttendance(req, res) {
        try {
            const date = req.query.date || new Date().toISOString().split('T')[0];
            const deptId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
            const search = req.query.search;
            const list = await services_1.AttendanceService.getAllAttendance(date, deptId, search);
            return sendSuccess(res, 'All employees attendance retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async correctAttendance(req, res) {
        try {
            const { employeeId, date, status, checkIn, checkOut } = req.body;
            if (!employeeId || !date || !status) {
                return sendError(res, 'employeeId, date, and status are required', [], 400);
            }
            const record = await services_1.AttendanceService.correctAttendance(req.user?.id || null, {
                employeeId,
                date,
                status,
                checkIn,
                checkOut
            }, req.ip);
            return sendSuccess(res, 'Attendance record updated successfully', record);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async bulkMark(req, res) {
        try {
            const { records } = req.body;
            if (!Array.isArray(records) || records.length === 0) {
                return sendError(res, 'records array is required', [], 400);
            }
            await services_1.AttendanceService.bulkMarkAttendance(req.user?.id || null, records, req.ip);
            return sendSuccess(res, 'Bulk attendance marked successfully');
        }
        catch (err) {
            return sendError(res, err.message);
        }
    }
};
// ==========================================
// 3. Leave Controller
// ==========================================
exports.LeaveController = {
    async getMyBalances(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const year = Number(req.query.year) || new Date().getFullYear();
            const balances = await services_1.LeaveService.getBalances(req.user.id, year);
            return sendSuccess(res, 'Balances retrieved successfully', balances || { sick_leave: 0, casual_leave: 0, earned_leave: 0 });
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async applyLeave(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { leaveType, startDate, endDate, reason } = req.body;
            if (!leaveType || !startDate || !endDate || !reason) {
                return sendError(res, 'All leave parameters are required', [], 400);
            }
            const request = await services_1.LeaveService.applyLeave(req.user.id, { leaveType, startDate, endDate, reason }, req.ip);
            return sendSuccess(res, 'Leave request submitted successfully', request, 201);
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    },
    async cancelLeave(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { requestId } = req.body;
            if (!requestId)
                return sendError(res, 'requestId is required', [], 400);
            await services_1.LeaveService.cancelLeave(req.user.id, requestId, req.ip);
            return sendSuccess(res, 'Leave request cancelled successfully');
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    },
    async getMyRequests(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const list = await services_1.LeaveService.getMyRequests(req.user.id);
            return sendSuccess(res, 'My leave requests retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getTeamRequests(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const list = await services_1.LeaveService.getTeamRequests(req.user.id);
            return sendSuccess(res, 'Team leave requests retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getAllRequests(req, res) {
        try {
            const list = await services_1.LeaveService.getAllRequests();
            return sendSuccess(res, 'All leave requests retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async processLeave(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { id, status, remarks } = req.body;
            if (!id || !status) {
                return sendError(res, 'Leave ID and status are required', [], 400);
            }
            const request = await services_1.LeaveService.processLeave(req.user.id, id, status, remarks || null, req.ip);
            return sendSuccess(res, `Leave request ${status.toLowerCase()} successfully`, request);
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    }
};
// ==========================================
// 4. Holiday Controller
// ==========================================
exports.HolidayController = {
    async getHolidays(req, res) {
        try {
            const year = Number(req.query.year) || new Date().getFullYear();
            const list = await services_1.HolidayService.getHolidays(year);
            return sendSuccess(res, 'Holidays retrieved successfully', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async createCompanyHoliday(req, res) {
        try {
            const { name, date } = req.body;
            if (!name || !date)
                return sendError(res, 'Name and date are required', [], 400);
            const holiday = await services_1.HolidayService.createCompanyHoliday(req.user?.id || null, name, date, req.ip);
            return sendSuccess(res, 'Company holiday registered', holiday, 201);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async deleteCompanyHoliday(req, res) {
        try {
            const id = Number(req.params.id);
            await services_1.HolidayService.deleteCompanyHoliday(req.user?.id || null, id, req.ip);
            return sendSuccess(res, 'Company holiday deleted');
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    }
};
// ==========================================
// 5. Payroll Controller
// ==========================================
exports.PayrollController = {
    async getCycles(req, res) {
        try {
            const cycles = await services_1.PayrollService.getCycles();
            return sendSuccess(res, 'Cycles list retrieved', cycles);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getRecords(req, res) {
        try {
            const cycleId = Number(req.params.cycleId);
            const list = await services_1.PayrollService.getRecords(cycleId);
            return sendSuccess(res, 'Payroll records list retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getMyPayslip(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const cycleId = Number(req.params.cycleId);
            const slip = await services_1.PayrollService.getMyPayslip(req.user.id, cycleId);
            return sendSuccess(res, 'Payslip statement retrieved', slip);
        }
        catch (err) {
            return sendError(res, err.message, [], 404);
        }
    },
    async uploadPayroll(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { month, year, records } = req.body;
            if (!month || !year || !Array.isArray(records)) {
                return sendError(res, 'month, year, and records are required', [], 400);
            }
            await services_1.PayrollService.uploadPayrollData(req.user.id, month, year, records, req.ip);
            return sendSuccess(res, 'Payroll draft uploaded successfully');
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    },
    async lockCycle(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const cycleId = Number(req.params.cycleId);
            const cycle = await services_1.PayrollService.lockPayrollCycle(req.user.id, cycleId, req.ip);
            return sendSuccess(res, 'Payroll cycle locked', cycle);
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    },
    async releasePayslips(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const cycleId = Number(req.params.cycleId);
            await services_1.PayrollService.releasePayslips(req.user.id, cycleId, req.ip);
            return sendSuccess(res, 'Payslips released successfully');
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    }
};
// ==========================================
// 6. Tasks Controller
// ==========================================
exports.TaskController = {
    async createTask(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { title, description, priority, dueDate, assignedTo } = req.body;
            if (!title || !description || !priority || !dueDate || !assignedTo) {
                return sendError(res, 'All details are required', [], 400);
            }
            const task = await services_1.TaskService.createTask(req.user.id, { title, description, priority, dueDate, assignedTo }, req.ip);
            return sendSuccess(res, 'Task assigned successfully', task, 201);
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    },
    async getMyTasks(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const list = await services_1.TaskService.getMyTasks(req.user.id);
            return sendSuccess(res, 'My assigned tasks list', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async getAssignedTasks(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const list = await services_1.TaskService.getAssignedTasks(req.user.id);
            return sendSuccess(res, 'Tasks assigned by me retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async updateStatus(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { id, status } = req.body;
            if (!id || !status)
                return sendError(res, 'Task ID and status are required', [], 400);
            const updated = await services_1.TaskService.updateTaskStatus(req.user.id, id, status, req.ip);
            return sendSuccess(res, 'Task status updated', updated);
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    },
    async getComments(req, res) {
        try {
            const list = await services_1.TaskService.getComments(req.params.taskId);
            return sendSuccess(res, 'Comments retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async postComment(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { taskId, comment } = req.body;
            if (!taskId || !comment)
                return sendError(res, 'taskId and comment are required', [], 400);
            const result = await services_1.TaskService.addComment(req.user.id, taskId, comment);
            return sendSuccess(res, 'Comment posted successfully', result, 201);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    }
};
// ==========================================
// 7. Directory Controller
// ==========================================
exports.DirectoryController = {
    async getDirectory(req, res) {
        try {
            const name = req.query.search;
            const deptId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
            const code = req.query.employeeCode;
            const list = await services_1.DirectoryService.searchEmployees({ name, departmentId: deptId, employeeCode: code });
            const safe = list.map(({ password_hash, refresh_token, ...safeObj }) => safeObj);
            return sendSuccess(res, 'Directory list retrieved', safe);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async createEmployee(req, res) {
        try {
            const emp = await services_1.DirectoryService.registerEmployee(req.user?.id || null, req.body, req.ip);
            const { password_hash, ...safe } = emp;
            return sendSuccess(res, 'Employee profile registered successfully', safe, 201);
        }
        catch (err) {
            return sendError(res, err.message, [], 400);
        }
    }
};
// ==========================================
// 8. Announcement Controller
// ==========================================
exports.AnnouncementController = {
    async getAnnouncements(req, res) {
        try {
            const list = await services_1.AnnouncementService.getAnnouncements();
            return sendSuccess(res, 'Announcements retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    },
    async createAnnouncement(req, res) {
        try {
            if (!req.user)
                return sendError(res, 'Unauthorized', [], 401);
            const { title, description, publishDate, expiryDate } = req.body;
            if (!title || !description || !publishDate || !expiryDate) {
                return sendError(res, 'All announcement fields are required', [], 400);
            }
            const ann = await services_1.AnnouncementService.createAnnouncement(req.user.id, { title, description, publishDate, expiryDate }, req.ip);
            return sendSuccess(res, 'Announcement published successfully', ann, 201);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    }
};
// ==========================================
// 9. Audit Log Controller
// ==========================================
exports.AuditLogController = {
    async getLogs(req, res) {
        try {
            const list = await services_1.AuditService.getLogs();
            return sendSuccess(res, 'Logs retrieved', list);
        }
        catch (err) {
            return sendError(res, err.message);
        }
    }
};
