import { Router } from 'express';
import { authMiddleware, requireRoles } from '../middlewares/authMiddleware';
import {
  AuthController,
  AttendanceController,
  LeaveController,
  HolidayController,
  PayrollController,
  TaskController,
  DirectoryController,
  AnnouncementController,
  AuditLogController
} from '../controllers';

const router = Router();

// ==========================================
// 1. Auth Routes
// ==========================================
router.post('/auth/login', AuthController.login);
router.post('/auth/refresh', AuthController.refreshToken);
router.post('/auth/forgot-password', AuthController.forgotPassword);
router.post('/auth/reset-password', AuthController.resetPassword);
router.get('/auth/profile', authMiddleware, AuthController.getProfile);
router.put('/auth/profile', authMiddleware, AuthController.updateProfile);

// ==========================================
// 2. Attendance Routes
// ==========================================
router.get('/attendance/my', authMiddleware, AttendanceController.getMyHistory);
router.get('/attendance/team', authMiddleware, requireRoles(['Manager', 'HR/Admin']), AttendanceController.getTeamAttendance);
router.get('/attendance/all', authMiddleware, requireRoles(['HR/Admin']), AttendanceController.getAllAttendance);
router.post('/attendance/update', authMiddleware, requireRoles(['HR/Admin']), AttendanceController.correctAttendance);
router.post('/attendance/bulk', authMiddleware, requireRoles(['HR/Admin']), AttendanceController.bulkMark);

// ==========================================
// 3. Leave Routes
// ==========================================
router.get('/leaves/balances', authMiddleware, LeaveController.getMyBalances);
router.post('/leaves/apply', authMiddleware, LeaveController.applyLeave);
router.post('/leaves/cancel', authMiddleware, LeaveController.cancelLeave);
router.get('/leaves/my', authMiddleware, LeaveController.getMyRequests);
router.get('/leaves/team', authMiddleware, requireRoles(['Manager', 'HR/Admin']), LeaveController.getTeamRequests);
router.get('/leaves/all', authMiddleware, requireRoles(['HR/Admin']), LeaveController.getAllRequests);
router.post('/leaves/process', authMiddleware, requireRoles(['Manager', 'HR/Admin']), LeaveController.processLeave);

// ==========================================
// 4. Holiday Routes
// ==========================================
router.get('/holidays', authMiddleware, HolidayController.getHolidays);
router.post('/holidays', authMiddleware, requireRoles(['HR/Admin']), HolidayController.createCompanyHoliday);
router.delete('/holidays/:id', authMiddleware, requireRoles(['HR/Admin']), HolidayController.deleteCompanyHoliday);

// ==========================================
// 5. Payroll Routes
// ==========================================
router.get('/payroll/cycles', authMiddleware, requireRoles(['Finance', 'HR/Admin']), PayrollController.getCycles);
router.get('/payroll/records/:cycleId', authMiddleware, requireRoles(['Finance', 'HR/Admin']), PayrollController.getRecords);
router.get('/payroll/my/:cycleId', authMiddleware, PayrollController.getMyPayslip);
router.post('/payroll/upload', authMiddleware, requireRoles(['Finance']), PayrollController.uploadPayroll);
router.post('/payroll/lock/:cycleId', authMiddleware, requireRoles(['Finance']), PayrollController.lockCycle);
router.post('/payroll/release/:cycleId', authMiddleware, requireRoles(['Finance']), PayrollController.releasePayslips);

// ==========================================
// 6. Task Routes
// ==========================================
router.post('/tasks', authMiddleware, requireRoles(['Manager', 'HR/Admin']), TaskController.createTask);
router.get('/tasks/my', authMiddleware, TaskController.getMyTasks);
router.get('/tasks/assigned', authMiddleware, requireRoles(['Manager', 'HR/Admin']), TaskController.getAssignedTasks);
router.post('/tasks/status', authMiddleware, TaskController.updateStatus);
router.get('/tasks/comments/:taskId', authMiddleware, TaskController.getComments);
router.post('/tasks/comments', authMiddleware, TaskController.postComment);

// ==========================================
// 7. Directory Routes
// ==========================================
router.get('/directory', authMiddleware, DirectoryController.getDirectory);
router.post('/directory/create', authMiddleware, requireRoles(['HR/Admin']), DirectoryController.createEmployee);

// ==========================================
// 8. Announcement Routes
// ==========================================
router.get('/announcements', authMiddleware, AnnouncementController.getAnnouncements);
router.post('/announcements', authMiddleware, requireRoles(['HR/Admin']), AnnouncementController.createAnnouncement);

// ==========================================
// 9. Audit Log Routes
// ==========================================
router.get('/audit-logs', authMiddleware, requireRoles(['HR/Admin']), AuditLogController.getLogs);

export default router;
