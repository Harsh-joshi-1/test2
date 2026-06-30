"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const controllers_1 = require("../controllers");
const router = (0, express_1.Router)();
// ==========================================
// 1. Auth Routes
// ==========================================
router.post('/auth/login', controllers_1.AuthController.login);
router.post('/auth/refresh', controllers_1.AuthController.refreshToken);
router.post('/auth/forgot-password', controllers_1.AuthController.forgotPassword);
router.post('/auth/reset-password', controllers_1.AuthController.resetPassword);
router.get('/auth/profile', authMiddleware_1.authMiddleware, controllers_1.AuthController.getProfile);
router.put('/auth/profile', authMiddleware_1.authMiddleware, controllers_1.AuthController.updateProfile);
// ==========================================
// 2. Attendance Routes
// ==========================================
router.get('/attendance/my', authMiddleware_1.authMiddleware, controllers_1.AttendanceController.getMyHistory);
router.get('/attendance/team', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Manager', 'HR/Admin']), controllers_1.AttendanceController.getTeamAttendance);
router.get('/attendance/all', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.AttendanceController.getAllAttendance);
router.post('/attendance/update', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.AttendanceController.correctAttendance);
router.post('/attendance/bulk', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.AttendanceController.bulkMark);
// ==========================================
// 3. Leave Routes
// ==========================================
router.get('/leaves/balances', authMiddleware_1.authMiddleware, controllers_1.LeaveController.getMyBalances);
router.post('/leaves/apply', authMiddleware_1.authMiddleware, controllers_1.LeaveController.applyLeave);
router.post('/leaves/cancel', authMiddleware_1.authMiddleware, controllers_1.LeaveController.cancelLeave);
router.get('/leaves/my', authMiddleware_1.authMiddleware, controllers_1.LeaveController.getMyRequests);
router.get('/leaves/team', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Manager', 'HR/Admin']), controllers_1.LeaveController.getTeamRequests);
router.get('/leaves/all', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.LeaveController.getAllRequests);
router.post('/leaves/process', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Manager', 'HR/Admin']), controllers_1.LeaveController.processLeave);
// ==========================================
// 4. Holiday Routes
// ==========================================
router.get('/holidays', authMiddleware_1.authMiddleware, controllers_1.HolidayController.getHolidays);
router.post('/holidays', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.HolidayController.createCompanyHoliday);
router.delete('/holidays/:id', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.HolidayController.deleteCompanyHoliday);
// ==========================================
// 5. Payroll Routes
// ==========================================
router.get('/payroll/cycles', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Finance', 'HR/Admin']), controllers_1.PayrollController.getCycles);
router.get('/payroll/records/:cycleId', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Finance', 'HR/Admin']), controllers_1.PayrollController.getRecords);
router.get('/payroll/my/:cycleId', authMiddleware_1.authMiddleware, controllers_1.PayrollController.getMyPayslip);
router.post('/payroll/upload', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Finance']), controllers_1.PayrollController.uploadPayroll);
router.post('/payroll/lock/:cycleId', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Finance']), controllers_1.PayrollController.lockCycle);
router.post('/payroll/release/:cycleId', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Finance']), controllers_1.PayrollController.releasePayslips);
// ==========================================
// 6. Task Routes
// ==========================================
router.post('/tasks', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Manager', 'HR/Admin']), controllers_1.TaskController.createTask);
router.get('/tasks/my', authMiddleware_1.authMiddleware, controllers_1.TaskController.getMyTasks);
router.get('/tasks/assigned', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['Manager', 'HR/Admin']), controllers_1.TaskController.getAssignedTasks);
router.post('/tasks/status', authMiddleware_1.authMiddleware, controllers_1.TaskController.updateStatus);
router.get('/tasks/comments/:taskId', authMiddleware_1.authMiddleware, controllers_1.TaskController.getComments);
router.post('/tasks/comments', authMiddleware_1.authMiddleware, controllers_1.TaskController.postComment);
// ==========================================
// 7. Directory Routes
// ==========================================
router.get('/directory', authMiddleware_1.authMiddleware, controllers_1.DirectoryController.getDirectory);
router.post('/directory/create', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.DirectoryController.createEmployee);
// ==========================================
// 8. Announcement Routes
// ==========================================
router.get('/announcements', authMiddleware_1.authMiddleware, controllers_1.AnnouncementController.getAnnouncements);
router.post('/announcements', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.AnnouncementController.createAnnouncement);
// ==========================================
// 9. Audit Log Routes
// ==========================================
router.get('/audit-logs', authMiddleware_1.authMiddleware, (0, authMiddleware_1.requireRoles)(['HR/Admin']), controllers_1.AuditLogController.getLogs);
exports.default = router;
