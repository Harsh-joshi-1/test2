import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import {
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Megaphone,
  AlertCircle,
  UserCheck,
  Briefcase,
  CheckSquare,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const isRole = (roles: string[]) => user ? roles.includes(user.role_name) : false;

  // 1. Fetch Indian public holidays & company holidays
  const { data: holidays = [] } = useQuery({
    queryKey: ['holidays'],
    queryFn: async () => {
      const res = await api.get('/holidays');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 2. Fetch announcements
  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: async () => {
      const res = await api.get('/announcements');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 3. Fetch leave balances
  const { data: leaveBalances = null } = useQuery({
    queryKey: ['leaveBalances'],
    queryFn: async () => {
      const res = await api.get('/leaves/balances');
      return res.data?.data || null;
    },
    enabled: !!user,
  });

  // 4. Fetch my tasks
  const { data: myTasks = [] } = useQuery({
    queryKey: ['myTasks'],
    queryFn: async () => {
      const res = await api.get('/tasks/my');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 5. Fetch my attendance history
  const { data: attendanceHistory = [] } = useQuery({
    queryKey: ['myAttendance'],
    queryFn: async () => {
      const res = await api.get('/attendance/my');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 6. Latest payslip (Try loading May 2026 slip ID 1)
  const { data: latestPayslip = null } = useQuery({
    queryKey: ['latestPayslip'],
    queryFn: async () => {
      const res = await api.get('/payroll/my/1');
      return res.data?.data || null;
    },
    enabled: !!user,
    retry: false, // Don't keep retrying if not released yet
  });

  // 7. Manager Team Attendance & Leaves
  const { data: teamAttendance = [] } = useQuery({
    queryKey: ['teamAttendance'],
    queryFn: async () => {
      const res = await api.get('/attendance/team');
      return res.data?.data || [];
    },
    enabled: !!user && isRole(['Manager', 'HR/Admin']),
  });

  const { data: teamLeaves = [] } = useQuery({
    queryKey: ['teamLeaves'],
    queryFn: async () => {
      const res = await api.get('/leaves/team');
      return res.data?.data || [];
    },
    enabled: !!user && isRole(['Manager', 'HR/Admin']),
  });

  // 8. Finance Cycles
  const { data: cycles = [] } = useQuery({
    queryKey: ['financeCycles'],
    queryFn: async () => {
      const res = await api.get('/payroll/cycles');
      return res.data?.data || [];
    },
    enabled: !!user && isRole(['Finance', 'HR/Admin']),
  });

  // Leave Approval Mutation
  const processLeaveMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'Approved' | 'Rejected' }) => {
      const res = await api.post('/leaves/process', { id, status });
      return res.data;
    },
    onSuccess: (data, variables) => {
      showToast(`Leave request ${variables.status.toLowerCase()} successfully`, 'success');
      queryClient.invalidateQueries({ queryKey: ['teamLeaves'] });
      queryClient.invalidateQueries({ queryKey: ['leaveBalances'] });
      queryClient.invalidateQueries({ queryKey: ['teamAttendance'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Operation failed', 'error');
    }
  });

  if (!user) return null;

  // Filter pending data
  const pendingTasks = myTasks.filter((t: any) => t.status !== 'Completed');
  const upcomingHolidays = holidays.filter((h: any) => new Date(h.date) >= new Date()).slice(0, 3);
  const activeAnnouncements = announcements.slice(0, 3);
  const pendingLeaves = teamLeaves.filter((l: any) => l.status === 'Pending');

  // Calculations
  const presentDays = attendanceHistory.filter((a: any) => ['Present', 'WFH'].includes(a.status)).length;
  const attendanceRate = attendanceHistory.length > 0 ? Math.round((presentDays / attendanceHistory.length) * 105) : 100;
  const finalRate = Math.min(100, attendanceRate);

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Hello, {user.first_name} {user.last_name}
          </h1>
          <p className="text-slate-400 mt-1">Review your workspace updates today.</p>
        </div>
        <div className="text-sm font-semibold px-4 py-2 bg-slate-800/40 border border-slate-800 rounded-xl text-brand-400">
          Role: {user.role_name} • {user.designation}
        </div>
      </div>

      {/* Employee Dashboard Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Summary */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Attendance Summary</span>
              <Clock className="w-5 h-5 text-brand-500" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="text-3xl font-black text-slate-100">{presentDays} Days</span>
                <span className="text-xs text-slate-500 font-bold">Present / WFH</span>
              </div>
              <p className="text-xs text-slate-400">Monthly Attendance Rate: <span className="text-brand-400 font-bold">{finalRate}%</span></p>
            </div>
          </div>
          <div className="mt-4">
            <Link to="/attendance" className="text-brand-400 hover:text-brand-300 font-semibold text-sm flex items-center gap-1">
              View History <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Leave Balance */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Leave Balance</span>
              <Calendar className="w-5 h-5 text-violet-500" />
            </div>
            {leaveBalances ? (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                  <p className="text-2xl font-black text-brand-400">{leaveBalances.sick_leave}</p>
                  <p className="text-[9px] text-slate-500 font-bold uppercase mt-1">Sick</p>
                </div>
                <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                  <p className="text-2xl font-black text-violet-400">{leaveBalances.casual_leave}</p>
                  <p className="text-[9px] text-slate-500 font-bold uppercase mt-1">Casual</p>
                </div>
                <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800">
                  <p className="text-2xl font-black text-fuchsia-400">{leaveBalances.earned_leave}</p>
                  <p className="text-[9px] text-slate-500 font-bold uppercase mt-1">Earned</p>
                </div>
              </div>
            ) : (
              <div className="h-14 flex items-center justify-center text-slate-500 text-xs">Loading balances...</div>
            )}
          </div>
          <div className="mt-4">
            <Link to="/leaves" className="text-brand-400 hover:text-brand-300 font-semibold text-sm flex items-center gap-1">
              Apply Time Off <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Latest Payslip */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Latest Payslip</span>
              <FileText className="w-5 h-5 text-fuchsia-500" />
            </div>
            {latestPayslip ? (
              <div className="space-y-1">
                <p className="text-xs text-slate-500 font-semibold uppercase">Net Amount Credited</p>
                <h3 className="text-2xl font-black text-emerald-400">₹{Number(latestPayslip.net_salary).toLocaleString('en-IN')}</h3>
                <p className="text-xs text-slate-400 font-medium">Cycle: {latestPayslip.month}/{latestPayslip.year}</p>
              </div>
            ) : (
              <div>
                <p className="text-slate-500 text-xs">No payroll released yet for recent cycles.</p>
              </div>
            )}
          </div>
          <div className="mt-4">
            <Link to="/payroll" className="text-brand-400 hover:text-brand-300 font-semibold text-sm flex items-center gap-1">
              Go to Payroll <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Announcements, Tasks, Holidays */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Tasks */}
        <div className="glass-card p-6 space-y-4 lg:col-span-2">
          <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <CheckSquare className="w-5 h-5 text-brand-500" />
            <span>Pending Tasks ({pendingTasks.length})</span>
          </h3>
          {pendingTasks.length > 0 ? (
            <div className="space-y-3">
              {pendingTasks.slice(0, 3).map((t: any) => (
                <div key={t.id} className="p-4 bg-slate-900/40 border border-slate-800 rounded-xl flex items-center justify-between hover:border-slate-700 transition-colors">
                  <div>
                    <h4 className="font-semibold text-slate-200 text-sm">{t.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Due: {t.due_date} • Priority: {t.priority}</p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    t.status === 'In Progress' ? 'border-sky-500/20 bg-sky-950/40 text-sky-400' : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                  }`}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-500 text-sm">No pending tasks. You are clear!</div>
          )}
        </div>

        {/* Holiday / Announcements sidebar */}
        <div className="space-y-6">
          {/* Upcoming Holiday */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-md font-bold uppercase tracking-wider text-slate-400">Next Upcoming Holiday</h3>
            {upcomingHolidays.length > 0 ? (
              <div className="bg-slate-900/50 p-4 border border-slate-800 rounded-xl">
                <p className="font-bold text-slate-200">{upcomingHolidays[0].name}</p>
                <p className="text-xs text-brand-400 mt-1 font-semibold">{upcomingHolidays[0].date} ({upcomingHolidays[0].type} Holiday)</p>
              </div>
            ) : (
              <p className="text-slate-500 text-xs">No upcoming holidays scheduled.</p>
            )}
          </div>

          {/* Announcements */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-md font-bold uppercase tracking-wider text-slate-400">Company News</h3>
            {activeAnnouncements.length > 0 ? (
              <div className="space-y-3">
                {activeAnnouncements.map((a: any) => (
                  <div key={a.id} className="text-xs border-b border-slate-800 pb-2 last:border-0 last:pb-0">
                    <h4 className="font-bold text-slate-300">{a.title}</h4>
                    <p className="text-slate-500 mt-0.5">{new Date(a.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-xs">No company news published.</p>
            )}
          </div>
        </div>
      </div>

      {/* Manager Widgets */}
      {isRole(['Manager', 'HR/Admin']) && (
        <div className="space-y-6 border-t border-slate-800/80 pt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Manager Dashboard</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Leaves */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
                <AlertCircle className="w-5 h-5 text-amber-500" />
                <span>Pending Leave Requests ({pendingLeaves.length})</span>
              </h3>
              {pendingLeaves.length > 0 ? (
                <div className="space-y-3">
                  {pendingLeaves.map((l: any) => (
                    <div key={l.id} className="p-4 bg-slate-900/50 border border-slate-800 rounded-xl space-y-3">
                      <div>
                        <h4 className="font-bold text-slate-200">{l.employee_name} ({l.employee_code})</h4>
                        <p className="text-xs text-slate-400 mt-1">{l.leave_type} Leave: {l.start_date} to {l.end_date}</p>
                        <p className="text-xs text-slate-500 italic mt-1 font-medium">" {l.reason} "</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => processLeaveMutation.mutate({ id: l.id, status: 'Approved' })}
                          disabled={processLeaveMutation.isPending}
                          className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30 transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => processLeaveMutation.mutate({ id: l.id, status: 'Rejected' })}
                          disabled={processLeaveMutation.isPending}
                          className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-rose-600/20 border border-rose-500/30 text-rose-400 hover:bg-rose-600/30 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-500 text-sm">No pending leave requests.</div>
              )}
            </div>

            {/* Team Attendance status */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
                <UserCheck className="w-5 h-5 text-brand-500" />
                <span>Team Attendance Status Today</span>
              </h3>
              {teamAttendance.length > 0 ? (
                <div className="divide-y divide-slate-800/60 max-h-60 overflow-y-auto pr-1">
                  {teamAttendance.map((rec: any) => (
                    <div key={rec.employee_id} className="py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-semibold text-slate-300">{rec.first_name} {rec.last_name}</p>
                        <p className="text-xs text-slate-500">{rec.designation}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        ['Present', 'WFH'].includes(rec.status)
                          ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                          : rec.status === 'Leave'
                          ? 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                          : 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                      }`}>
                        {rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 text-sm text-center py-6">No direct reports logged attendance yet.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Finance Widgets */}
      {isRole(['Finance', 'HR/Admin']) && (
        <div className="space-y-6 border-t border-slate-800/80 pt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Finance Dashboard</h2>
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
              <Briefcase className="w-5 h-5 text-indigo-500" />
              <span>Payroll Summary & Cycles</span>
            </h3>
            {cycles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cycles.map((c: any) => (
                  <div key={c.id} className="p-4 bg-slate-900/40 border border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-200">Month: {c.month} / Year: {c.year}</h4>
                      <p className="text-xs text-slate-500 mt-1">Status: {c.is_locked ? 'Locked' : 'Draft'}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      c.is_locked ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400' : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                    }`}>
                      {c.is_locked ? 'Locked' : 'Draft'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-slate-500 text-sm">No payroll cycles configured.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
