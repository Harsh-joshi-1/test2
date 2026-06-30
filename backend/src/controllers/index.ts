import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import {
  AuthService,
  AttendanceService,
  LeaveService,
  PayrollService,
  TaskService,
  HolidayService,
  AnnouncementService,
  DirectoryService,
  AuditService
} from '../services';
import { EmployeeRepository } from '../repositories';

// Helper to standardise responses
const sendSuccess = (res: Response, message: string, data: any = {}, status: number = 200) => {
  return res.status(status).json({
    success: true,
    message,
    data
  });
};

const sendError = (res: Response, message: string, errors: any[] = [], status: number = 500) => {
  return res.status(status).json({
    success: false,
    message,
    errors
  });
};

// ==========================================
// 1. Auth Controller
// ==========================================
export const AuthController = {
  async login(req: AuthenticatedRequest, res: Response) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return sendError(res, 'Email and password are required', [], 400);
      }
      const data = await AuthService.login(email, password, req.ip);
      return sendSuccess(res, 'Login successful', data);
    } catch (err: any) {
      return sendError(res, err.message, [], 401);
    }
  },

  async refreshToken(req: AuthenticatedRequest, res: Response) {
    try {
      const { token } = req.body;
      if (!token) {
        return sendError(res, 'Refresh token is required', [], 400);
      }
      const tokens = await AuthService.refresh(token);
      return sendSuccess(res, 'Tokens refreshed successfully', tokens);
    } catch (err: any) {
      return sendError(res, err.message, [], 401);
    }
  },

  async getProfile(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const emp = await EmployeeRepository.findById(req.user.id);
      if (!emp) return sendError(res, 'Employee not found', [], 404);
      
      const { password_hash, refresh_token, ...safe } = emp as any;
      return sendSuccess(res, 'Profile retrieved successfully', safe);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async updateProfile(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      
      const allowed = ['phone', 'emergency_contact_name', 'emergency_contact_phone', 'bank_name', 'bank_account_no', 'bank_ifsc', 'photo_url', 'address'];
      const updateData: any = {};
      for (const k of allowed) {
        if (req.body[k] !== undefined) updateData[k] = req.body[k];
      }

      const updated = await EmployeeRepository.update(req.user.id, updateData);
      return sendSuccess(res, 'Profile settings updated successfully', updated);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async forgotPassword(req: AuthenticatedRequest, res: Response) {
    try {
      const { email } = req.body;
      if (!email) return sendError(res, 'Email is required', [], 400);
      const token = await AuthService.requestPasswordReset(email);
      return sendSuccess(res, 'Reset token generated (Mock Mode)', { token });
    } catch (err: any) {
      return sendError(res, err.message, [], 404);
    }
  },

  async resetPassword(req: AuthenticatedRequest, res: Response) {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) {
        return sendError(res, 'Token and new password are required', [], 400);
      }
      await AuthService.resetPassword(token, newPassword, req.ip);
      return sendSuccess(res, 'Password reset successfully');
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  }
};

// ==========================================
// 2. Attendance Controller
// ==========================================
export const AttendanceController = {
  async getMyHistory(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { startDate, endDate } = req.query;
      const history = await AttendanceService.getMyHistory(req.user.id, startDate as string, endDate as string);
      return sendSuccess(res, 'Attendance history retrieved', history);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getTeamAttendance(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
      const records = await AttendanceService.getTeamAttendance(req.user.id, date);
      return sendSuccess(res, 'Team attendance retrieved', records);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getAllAttendance(req: AuthenticatedRequest, res: Response) {
    try {
      const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
      const deptId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
      const search = req.query.search as string;
      const list = await AttendanceService.getAllAttendance(date, deptId, search);
      return sendSuccess(res, 'All employees attendance retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async correctAttendance(req: AuthenticatedRequest, res: Response) {
    try {
      const { employeeId, date, status, checkIn, checkOut } = req.body;
      if (!employeeId || !date || !status) {
        return sendError(res, 'employeeId, date, and status are required', [], 400);
      }
      const record = await AttendanceService.correctAttendance(req.user?.id || null, {
        employeeId,
        date,
        status,
        checkIn,
        checkOut
      }, req.ip);
      return sendSuccess(res, 'Attendance record updated successfully', record);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async bulkMark(req: AuthenticatedRequest, res: Response) {
    try {
      const { records } = req.body;
      if (!Array.isArray(records) || records.length === 0) {
        return sendError(res, 'records array is required', [], 400);
      }
      await AttendanceService.bulkMarkAttendance(req.user?.id || null, records, req.ip);
      return sendSuccess(res, 'Bulk attendance marked successfully');
    } catch (err: any) {
      return sendError(res, err.message);
    }
  }
};

// ==========================================
// 3. Leave Controller
// ==========================================
export const LeaveController = {
  async getMyBalances(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const year = Number(req.query.year) || new Date().getFullYear();
      const balances = await LeaveService.getBalances(req.user.id, year);
      return sendSuccess(res, 'Balances retrieved successfully', balances || { sick_leave: 0, casual_leave: 0, earned_leave: 0 });
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async applyLeave(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { leaveType, startDate, endDate, reason } = req.body;
      if (!leaveType || !startDate || !endDate || !reason) {
        return sendError(res, 'All leave parameters are required', [], 400);
      }
      const request = await LeaveService.applyLeave(req.user.id, { leaveType, startDate, endDate, reason }, req.ip);
      return sendSuccess(res, 'Leave request submitted successfully', request, 201);
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  },

  async cancelLeave(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { requestId } = req.body;
      if (!requestId) return sendError(res, 'requestId is required', [], 400);
      await LeaveService.cancelLeave(req.user.id, requestId, req.ip);
      return sendSuccess(res, 'Leave request cancelled successfully');
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  },

  async getMyRequests(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const list = await LeaveService.getMyRequests(req.user.id);
      return sendSuccess(res, 'My leave requests retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getTeamRequests(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const list = await LeaveService.getTeamRequests(req.user.id);
      return sendSuccess(res, 'Team leave requests retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getAllRequests(req: AuthenticatedRequest, res: Response) {
    try {
      const list = await LeaveService.getAllRequests();
      return sendSuccess(res, 'All leave requests retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async processLeave(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { id, status, remarks } = req.body;
      if (!id || !status) {
        return sendError(res, 'Leave ID and status are required', [], 400);
      }
      const request = await LeaveService.processLeave(req.user.id, id, status, remarks || null, req.ip);
      return sendSuccess(res, `Leave request ${status.toLowerCase()} successfully`, request);
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  }
};

// ==========================================
// 4. Holiday Controller
// ==========================================
export const HolidayController = {
  async getHolidays(req: AuthenticatedRequest, res: Response) {
    try {
      const year = Number(req.query.year) || new Date().getFullYear();
      const list = await HolidayService.getHolidays(year);
      return sendSuccess(res, 'Holidays retrieved successfully', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async createCompanyHoliday(req: AuthenticatedRequest, res: Response) {
    try {
      const { name, date } = req.body;
      if (!name || !date) return sendError(res, 'Name and date are required', [], 400);
      const holiday = await HolidayService.createCompanyHoliday(req.user?.id || null, name, date, req.ip);
      return sendSuccess(res, 'Company holiday registered', holiday, 201);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async deleteCompanyHoliday(req: AuthenticatedRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      await HolidayService.deleteCompanyHoliday(req.user?.id || null, id, req.ip);
      return sendSuccess(res, 'Company holiday deleted');
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  }
};

// ==========================================
// 5. Payroll Controller
// ==========================================
export const PayrollController = {
  async getCycles(req: AuthenticatedRequest, res: Response) {
    try {
      const cycles = await PayrollService.getCycles();
      return sendSuccess(res, 'Cycles list retrieved', cycles);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getRecords(req: AuthenticatedRequest, res: Response) {
    try {
      const cycleId = Number(req.params.cycleId);
      const list = await PayrollService.getRecords(cycleId);
      return sendSuccess(res, 'Payroll records list retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getMyPayslip(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const cycleId = Number(req.params.cycleId);
      const slip = await PayrollService.getMyPayslip(req.user.id, cycleId);
      return sendSuccess(res, 'Payslip statement retrieved', slip);
    } catch (err: any) {
      return sendError(res, err.message, [], 404);
    }
  },

  async uploadPayroll(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { month, year, records } = req.body;
      if (!month || !year || !Array.isArray(records)) {
        return sendError(res, 'month, year, and records are required', [], 400);
      }
      await PayrollService.uploadPayrollData(req.user.id, month, year, records, req.ip);
      return sendSuccess(res, 'Payroll draft uploaded successfully');
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  },

  async lockCycle(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const cycleId = Number(req.params.cycleId);
      const cycle = await PayrollService.lockPayrollCycle(req.user.id, cycleId, req.ip);
      return sendSuccess(res, 'Payroll cycle locked', cycle);
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  },

  async releasePayslips(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const cycleId = Number(req.params.cycleId);
      await PayrollService.releasePayslips(req.user.id, cycleId, req.ip);
      return sendSuccess(res, 'Payslips released successfully');
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  }
};

// ==========================================
// 6. Tasks Controller
// ==========================================
export const TaskController = {
  async createTask(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { title, description, priority, dueDate, assignedTo } = req.body;
      if (!title || !description || !priority || !dueDate || !assignedTo) {
        return sendError(res, 'All details are required', [], 400);
      }
      const task = await TaskService.createTask(req.user.id, { title, description, priority, dueDate, assignedTo }, req.ip);
      return sendSuccess(res, 'Task assigned successfully', task, 201);
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  },

  async getMyTasks(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const list = await TaskService.getMyTasks(req.user.id);
      return sendSuccess(res, 'My assigned tasks list', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async getAssignedTasks(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const list = await TaskService.getAssignedTasks(req.user.id);
      return sendSuccess(res, 'Tasks assigned by me retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async updateStatus(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { id, status } = req.body;
      if (!id || !status) return sendError(res, 'Task ID and status are required', [], 400);
      const updated = await TaskService.updateTaskStatus(req.user.id, id, status, req.ip);
      return sendSuccess(res, 'Task status updated', updated);
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  },

  async getComments(req: AuthenticatedRequest, res: Response) {
    try {
      const list = await TaskService.getComments(req.params.taskId);
      return sendSuccess(res, 'Comments retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async postComment(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { taskId, comment } = req.body;
      if (!taskId || !comment) return sendError(res, 'taskId and comment are required', [], 400);
      const result = await TaskService.addComment(req.user.id, taskId, comment);
      return sendSuccess(res, 'Comment posted successfully', result, 201);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  }
};

// ==========================================
// 7. Directory Controller
// ==========================================
export const DirectoryController = {
  async getDirectory(req: AuthenticatedRequest, res: Response) {
    try {
      const name = req.query.search as string;
      const deptId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
      const code = req.query.employeeCode as string;
      const list = await DirectoryService.searchEmployees({ name, departmentId: deptId, employeeCode: code });
      
      const safe = list.map(({ password_hash, refresh_token, ...safeObj }) => safeObj);
      return sendSuccess(res, 'Directory list retrieved', safe);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async createEmployee(req: AuthenticatedRequest, res: Response) {
    try {
      const emp = await DirectoryService.registerEmployee(req.user?.id || null, req.body, req.ip);
      const { password_hash, ...safe } = emp as any;
      return sendSuccess(res, 'Employee profile registered successfully', safe, 201);
    } catch (err: any) {
      return sendError(res, err.message, [], 400);
    }
  }
};

// ==========================================
// 8. Announcement Controller
// ==========================================
export const AnnouncementController = {
  async getAnnouncements(req: AuthenticatedRequest, res: Response) {
    try {
      const list = await AnnouncementService.getAnnouncements();
      return sendSuccess(res, 'Announcements retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  },

  async createAnnouncement(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) return sendError(res, 'Unauthorized', [], 401);
      const { title, description, publishDate, expiryDate } = req.body;
      if (!title || !description || !publishDate || !expiryDate) {
        return sendError(res, 'All announcement fields are required', [], 400);
      }
      const ann = await AnnouncementService.createAnnouncement(req.user.id, { title, description, publishDate, expiryDate }, req.ip);
      return sendSuccess(res, 'Announcement published successfully', ann, 201);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  }
};

// ==========================================
// 9. Audit Log Controller
// ==========================================
export const AuditLogController = {
  async getLogs(req: AuthenticatedRequest, res: Response) {
    try {
      const list = await AuditService.getLogs();
      return sendSuccess(res, 'Logs retrieved', list);
    } catch (err: any) {
      return sendError(res, err.message);
    }
  }
};
