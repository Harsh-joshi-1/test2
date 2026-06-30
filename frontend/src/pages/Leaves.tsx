import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { CalendarDays, Plus, Clock, CheckCircle } from 'lucide-react';

const leaveSchema = z.object({
  leaveType: z.enum(['Casual', 'Sick', 'Earned', 'WFH', 'Half Day']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  reason: z.string().min(5, 'Reason must be at least 5 characters')
});

type LeaveFormValues = z.infer<typeof leaveSchema>;

const Leaves: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<LeaveFormValues>({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      leaveType: 'Sick',
    }
  });

  const isManagerOrAdmin = user ? ['Manager', 'HR/Admin'].includes(user.role_name) : false;

  // 1. Fetch balances
  const { data: balances = null } = useQuery({
    queryKey: ['leaveBalancesPage'],
    queryFn: async () => {
      const res = await api.get('/leaves/balances');
      return res.data?.data || null;
    },
    enabled: !!user,
  });

  // 2. Fetch my leave history
  const { data: requests = [], isLoading: myRequestsLoading } = useQuery({
    queryKey: ['myLeaveRequests'],
    queryFn: async () => {
      const res = await api.get('/leaves/my');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 3. Fetch team leave requests (Managers)
  const { data: teamRequests = [], isLoading: teamRequestsLoading } = useQuery({
    queryKey: ['teamLeaveRequests'],
    queryFn: async () => {
      const res = await api.get('/leaves/team');
      return res.data?.data || [];
    },
    enabled: !!user && isManagerOrAdmin,
  });

  // Apply Leave Mutation
  const applyMutation = useMutation({
    mutationFn: async (data: LeaveFormValues) => {
      const res = await api.post('/leaves/apply', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Leave request submitted successfully.', 'success');
      setShowApplyModal(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['myLeaveRequests'] });
      queryClient.invalidateQueries({ queryKey: ['leaveBalancesPage'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Submission failed.', 'error');
    }
  });

  // Cancel Pending Leave Mutation
  const cancelMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const res = await api.post('/leaves/cancel', { requestId });
      return res.data;
    },
    onSuccess: () => {
      showToast('Leave request cancelled.', 'success');
      queryClient.invalidateQueries({ queryKey: ['myLeaveRequests'] });
      queryClient.invalidateQueries({ queryKey: ['leaveBalancesPage'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Cancellation failed.', 'error');
    }
  });

  // Process Leave Mutation (Approve/Reject with Remarks)
  const processMutation = useMutation({
    mutationFn: async ({ id, status, remarks }: { id: string; status: 'Approved' | 'Rejected'; remarks: string }) => {
      const res = await api.post('/leaves/process', { id, status, remarks });
      return res.data;
    },
    onSuccess: (data, variables) => {
      showToast(`Leave request ${variables.status.toLowerCase()} successfully.`, 'success');
      setProcessingId(null);
      setRemarks('');
      queryClient.invalidateQueries({ queryKey: ['teamLeaveRequests'] });
      queryClient.invalidateQueries({ queryKey: ['leaveBalancesPage'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Operation failed.', 'error');
    }
  });

  const onSubmitApply = (values: LeaveFormValues) => {
    applyMutation.mutate(values);
  };

  const handleCancelClick = (id: string) => {
    if (window.confirm('Cancel this pending leave request?')) {
      cancelMutation.mutate(id);
    }
  };

  const handleProcessSubmit = (id: string, status: 'Approved' | 'Rejected') => {
    if (!remarks.trim()) return showToast('Please add processing remarks.', 'warning');
    processMutation.mutate({ id, status, remarks });
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Leave Management</h1>
          <p className="text-slate-400 mt-1">Apply for leaves and coordinate time off requests.</p>
        </div>
        <button
          onClick={() => setShowApplyModal(true)}
          className="glass-btn-primary flex items-center justify-center gap-2 self-start"
        >
          <Plus className="w-5 h-5" />
          <span>Apply for Leave</span>
        </button>
      </div>

      {/* Leave balances */}
      {balances ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="glass-card p-6 border-brand-500/20 bg-brand-950/10">
            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Sick Leave Balance</h4>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-4xl font-black text-brand-400">{balances.sick_leave}</span>
              <span className="text-xs text-slate-500 font-bold">DAYS</span>
            </div>
            <div className="w-full bg-slate-800 h-1 rounded-full mt-4 overflow-hidden">
              <div className="bg-brand-500 h-full" style={{ width: `${(balances.sick_leave / 12) * 100}%` }}></div>
            </div>
          </div>

          <div className="glass-card p-6 border-violet-500/20 bg-violet-950/10">
            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Casual Leave Balance</h4>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-4xl font-black text-violet-400">{balances.casual_leave}</span>
              <span className="text-xs text-slate-500 font-bold">DAYS</span>
            </div>
            <div className="w-full bg-slate-800 h-1 rounded-full mt-4 overflow-hidden">
              <div className="bg-violet-500 h-full" style={{ width: `${(balances.casual_leave / 12) * 100}%` }}></div>
            </div>
          </div>

          <div className="glass-card p-6 border-fuchsia-500/20 bg-fuchsia-950/10">
            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Earned Leave Balance</h4>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-4xl font-black text-fuchsia-400">{balances.earned_leave}</span>
              <span className="text-xs text-slate-500 font-bold">DAYS</span>
            </div>
            <div className="w-full bg-slate-800 h-1 rounded-full mt-4 overflow-hidden">
              <div className="bg-fuchsia-500 h-full" style={{ width: `${(balances.earned_leave / 15) * 100}%` }}></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-800/40 rounded-2xl" />)}
        </div>
      )}

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <Clock className="w-5 h-5 text-brand-500" />
            <span>Leave Applications History</span>
          </h2>

          {myRequestsLoading ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-16 bg-slate-800/40 rounded-xl animate-pulse" />)}
            </div>
          ) : requests.length > 0 ? (
            <div className="space-y-4">
              {requests.map((r: any) => (
                <div key={r.id} className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200">{r.leave_type} Leave</span>
                      <span className={`glass-badge ${
                        r.status === 'Approved'
                          ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                          : r.status === 'Rejected'
                          ? 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                          : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                      }`}>
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Date: {r.start_date} to {r.end_date}</p>
                    <p className="text-xs text-slate-500 italic">" {r.reason} "</p>
                    {r.remarks && (
                      <p className="text-xs text-slate-400 font-semibold mt-1">Remarks: {r.remarks}</p>
                    )}
                  </div>
                  {r.status === 'Pending' && (
                    <button
                      onClick={() => handleCancelClick(r.id)}
                      className="text-xs font-bold text-rose-400 hover:text-rose-300 border border-rose-500/20 px-3 py-1.5 rounded-lg bg-rose-500/5"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center py-12 text-slate-500 text-sm">No leave history found.</p>
          )}
        </div>

        {/* Manager Review Sidebar */}
        {isManagerOrAdmin && (
          <div className="glass-card p-6 space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <CalendarDays className="w-5 h-5 text-violet-500" />
              <span>Pending Reviews ({teamRequests.filter((tr: any) => tr.status === 'Pending').length})</span>
            </h2>

            {teamRequestsLoading ? (
              <div className="h-28 bg-slate-800/40 rounded-xl animate-pulse" />
            ) : teamRequests.filter((tr: any) => tr.status === 'Pending').length > 0 ? (
              <div className="space-y-4">
                {teamRequests.filter((tr: any) => tr.status === 'Pending').map((tr: any) => (
                  <div key={tr.id} className="p-4 bg-slate-900/50 border border-slate-800 rounded-xl space-y-3">
                    <div>
                      <h4 className="font-bold text-slate-200">{tr.employee_name}</h4>
                      <p className="text-xs text-slate-400 mt-1">{tr.leave_type} Leave: {tr.start_date} to {tr.end_date}</p>
                      <p className="text-xs text-slate-500 italic mt-1 font-medium">" {tr.reason} "</p>
                    </div>

                    {processingId === tr.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Add Remarks..."
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          className="w-full glass-input py-1.5 text-xs bg-slate-950/40"
                          required
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleProcessSubmit(tr.id, 'Approved')}
                            className="flex-1 py-1 rounded text-[10px] font-bold bg-emerald-600/30 text-emerald-400"
                          >
                            Confirm Approve
                          </button>
                          <button
                            onClick={() => handleProcessSubmit(tr.id, 'Rejected')}
                            className="flex-1 py-1 rounded text-[10px] font-bold bg-rose-600/30 text-rose-400"
                          >
                            Confirm Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setProcessingId(tr.id)}
                        className="w-full py-1.5 rounded-lg text-xs font-bold bg-brand-600/20 border border-brand-500/30 text-brand-400 hover:bg-brand-600/30 transition-colors"
                      >
                        Process Request
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-12 text-slate-500 text-sm">No team requests pending.</p>
            )}
          </div>
        )}
      </div>

      {/* APPLY MODAL */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmitApply)} className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold">Apply for Leave</h3>
              <p className="text-xs text-slate-400 mt-1">Submit request details for manager assessment.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Leave Type</label>
                <select
                  {...register('leaveType')}
                  className="w-full glass-input bg-slate-950"
                >
                  <option value="Sick">Sick Leave</option>
                  <option value="Casual">Casual Leave</option>
                  <option value="Earned">Earned Leave</option>
                  <option value="WFH">Work From Home (WFH)</option>
                  <option value="Half Day">Half Day</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
                  <input
                    type="date"
                    {...register('startDate')}
                    className="w-full glass-input"
                  />
                  {errors.startDate && (
                    <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.startDate.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
                  <input
                    type="date"
                    {...register('endDate')}
                    className="w-full glass-input"
                  />
                  {errors.endDate && (
                    <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.endDate.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Reason</label>
                <textarea
                  placeholder="Explain reason for request..."
                  {...register('reason')}
                  className="w-full glass-input min-h-24 resize-none"
                />
                {errors.reason && (
                  <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.reason.message}</p>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={applyMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm"
              >
                {applyMutation.isPending ? 'Submitting...' : 'Submit Application'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowApplyModal(false);
                  reset();
                }}
                className="flex-1 glass-btn-secondary py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Leaves;
