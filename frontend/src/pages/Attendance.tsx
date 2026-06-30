import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Calendar as CalendarIcon, UserCheck, Plus, Search, Filter } from 'lucide-react';

const Attendance: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  // HR search/filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Modals state
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [editStatus, setEditStatus] = useState('Present');
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('Present');
  const [bulkSelectedEmployees, setBulkSelectedEmployees] = useState<string[]>([]);

  const isHR = user?.role_name === 'HR/Admin';

  // 1. Fetch employee's personal attendance history
  const { data: history = [], isLoading: myHistoryLoading } = useQuery({
    queryKey: ['myAttendanceHistory'],
    queryFn: async () => {
      const res = await api.get('/attendance/my');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 2. Fetch all directory for bulk selector
  const { data: directoryList = [] } = useQuery({
    queryKey: ['directoryListForBulk'],
    queryFn: async () => {
      const res = await api.get('/directory');
      return res.data?.data || [];
    },
    enabled: !!user && isHR,
  });

  // 3. Fetch HR sheet records
  const { data: allRecords = [], isLoading: allRecordsLoading } = useQuery({
    queryKey: ['hrAttendanceRecords', selectedDate, selectedDept, searchQuery],
    queryFn: async () => {
      const res = await api.get(`/attendance/all`, {
        params: {
          date: selectedDate,
          departmentId: selectedDept || undefined,
          search: searchQuery || undefined
        }
      });
      return res.data?.data || [];
    },
    enabled: !!user && isHR,
  });

  // Correction Mutation
  const correctMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/attendance/update', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Attendance corrected successfully.', 'success');
      setEditingRecord(null);
      queryClient.invalidateQueries({ queryKey: ['hrAttendanceRecords'] });
      queryClient.invalidateQueries({ queryKey: ['myAttendanceHistory'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Correction failed.', 'error');
    }
  });

  // Bulk Mutation
  const bulkMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/attendance/bulk', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Bulk attendance marked successfully.', 'success');
      setShowBulkModal(false);
      setBulkSelectedEmployees([]);
      queryClient.invalidateQueries({ queryKey: ['hrAttendanceRecords'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Bulk mark failed.', 'error');
    }
  });

  const handleUpdateRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    correctMutation.mutate({
      employeeId: editingRecord.employee_id,
      date: selectedDate,
      status: editStatus,
      checkIn: editCheckIn || null,
      checkOut: editCheckOut || null
    });
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkSelectedEmployees.length === 0) return showToast('Please select employees.', 'warning');
    
    const records = bulkSelectedEmployees.map(empId => ({
      employee_id: empId,
      date: selectedDate,
      status: bulkStatus
    }));
    bulkMutation.mutate({ records });
  };

  const toggleSelectAllEmployees = () => {
    if (bulkSelectedEmployees.length === directoryList.length) {
      setBulkSelectedEmployees([]);
    } else {
      setBulkSelectedEmployees(directoryList.map((e: any) => e.id));
    }
  };

  const toggleEmployeeSelection = (id: string) => {
    if (bulkSelectedEmployees.includes(id)) {
      setBulkSelectedEmployees(prev => prev.filter(eid => eid !== id));
    } else {
      setBulkSelectedEmployees(prev => [...prev, id]);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Attendance Ledger</h1>
        <p className="text-slate-400 mt-1">
          {isHR ? 'Review, modify, and bulk mark staff attendance registers.' : 'Check your personal monthly attendance logs.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Employee History (always shown to verify) */}
        <div className="glass-card p-6 lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <CalendarIcon className="w-5 h-5 text-brand-500" />
            <span>My Monthly Attendance</span>
          </h2>

          {myHistoryLoading ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-14 bg-slate-800/40 rounded-xl animate-pulse" />)}
            </div>
          ) : history.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase text-xs">
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Check In</th>
                    <th className="pb-3">Check Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {history.map((row: any) => (
                    <tr key={row.date} className="hover:bg-slate-900/20">
                      <td className="py-4 font-semibold text-slate-200">{row.date}</td>
                      <td className="py-4">
                        <span className={`glass-badge ${
                          ['Present', 'WFH'].includes(row.status)
                            ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                            : row.status === 'Leave'
                            ? 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                            : 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                        }`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-4 font-mono text-xs">{row.check_in || '--:--'}</td>
                      <td className="py-4 font-mono text-xs">{row.check_out || '--:--'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">No logs generated for this month.</div>
          )}
        </div>

        {/* Right Side: Stats Panel */}
        <div className="glass-card p-6 space-y-4 h-fit">
          <h3 className="text-lg font-bold">Attendance Statistics</h3>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-xl">
              <p className="text-3xl font-black text-emerald-400">
                {history.filter((a: any) => ['Present', 'WFH'].includes(a.status)).length}
              </p>
              <p className="text-[10px] text-slate-500 mt-1 font-bold uppercase">Present/WFH</p>
            </div>
            <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-xl">
              <p className="text-3xl font-black text-rose-400">
                {history.filter((a: any) => a.status === 'Absent').length}
              </p>
              <p className="text-[10px] text-slate-500 mt-1 font-bold uppercase">Absent</p>
            </div>
          </div>
        </div>
      </div>

      {/* HR WORKFLOW */}
      {isHR && (
        <div className="space-y-6 border-t border-slate-800/80 pt-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">HR Administrative Overrides</h2>
              <p className="text-slate-400 mt-1">Verify logs and run manual corrections.</p>
            </div>
            <button
              onClick={() => setShowBulkModal(true)}
              className="glass-btn-primary flex items-center justify-center gap-2 self-start"
            >
              <Plus className="w-5 h-5" />
              <span>Bulk Mark Attendance</span>
            </button>
          </div>

          {/* Search/Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Search Employee..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full glass-input pl-10"
              />
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full glass-input pl-10 appearance-none bg-slate-950/40"
              >
                <option value="">All Departments</option>
                <option value="1">Engineering</option>
                <option value="2">Human Resources</option>
                <option value="3">Finance</option>
                <option value="4">Operations</option>
              </select>
            </div>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full glass-input"
            />
          </div>

          {/* HR Overrides list */}
          <div className="glass-panel rounded-2xl p-6">
            {allRecordsLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <div key={i} className="h-12 bg-slate-800/40 rounded-xl animate-pulse" />)}
              </div>
            ) : allRecords.length > 0 ? (
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase text-xs">
                    <th className="pb-3">Code</th>
                    <th className="pb-3">Employee</th>
                    <th className="pb-3">Department</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Check In</th>
                    <th className="pb-3">Check Out</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {allRecords.map((row: any) => (
                    <tr key={row.employee_id}>
                      <td className="py-4 font-mono font-bold text-xs">{row.employee_code}</td>
                      <td className="py-4 font-medium text-slate-200">{row.first_name} {row.last_name}</td>
                      <td className="py-4 text-xs text-slate-400">{row.department_name || 'N/A'}</td>
                      <td className="py-4">
                        <span className={`glass-badge ${
                          ['Present', 'WFH'].includes(row.status)
                            ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                            : row.status === 'Leave'
                            ? 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                            : 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                        }`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-4 font-mono text-xs">{row.check_in || '--:--'}</td>
                      <td className="py-4 font-mono text-xs">{row.check_out || '--:--'}</td>
                      <td className="py-4 text-right">
                        <button
                          onClick={() => {
                            setEditingRecord(row);
                            setEditStatus(row.status);
                            setEditCheckIn(row.check_in || '');
                            setEditCheckOut(row.check_out || '');
                          }}
                          className="text-xs font-bold text-brand-400 hover:text-brand-300 border border-brand-500/20 px-2.5 py-1 rounded-lg bg-brand-500/5"
                        >
                          Modify
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-slate-500 text-center py-6 text-sm">No employees match filters.</p>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingRecord && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleUpdateRecordSubmit} className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold">Override Attendance</h3>
              <p className="text-xs text-slate-400 mt-1">
                Updating record for {editingRecord.first_name} {editingRecord.last_name} on {selectedDate}.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full glass-input bg-slate-950"
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Half Day">Half Day</option>
                  <option value="WFH">Work From Home (WFH)</option>
                  <option value="Leave">Leave</option>
                  <option value="Holiday">Holiday</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Check In</label>
                  <input
                    type="text"
                    placeholder="09:00:00"
                    value={editCheckIn}
                    onChange={(e) => setEditCheckIn(e.target.value)}
                    className="w-full glass-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Check Out</label>
                  <input
                    type="text"
                    placeholder="18:00:00"
                    value={editCheckOut}
                    onChange={(e) => setEditCheckOut(e.target.value)}
                    className="w-full glass-input"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={correctMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm"
              >
                {correctMutation.isPending ? 'Saving...' : 'Save Correction'}
              </button>
              <button type="button" onClick={() => setEditingRecord(null)} className="flex-1 glass-btn-secondary py-2 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* BULK MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleBulkSubmit} className="glass-panel w-full max-w-lg rounded-3xl p-6 space-y-6 flex flex-col max-h-[85vh]">
            <div>
              <h3 className="text-xl font-bold">Bulk Mark Registers</h3>
              <p className="text-xs text-slate-400 mt-1">Log status for multiple employees on {selectedDate}</p>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Status</label>
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value)}
                  className="w-full glass-input bg-slate-950"
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Half Day">Half Day</option>
                  <option value="WFH">Work From Home (WFH)</option>
                  <option value="Leave">Leave</option>
                  <option value="Holiday">Holiday</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Select Staff</label>
                  <button
                    type="button"
                    onClick={toggleSelectAllEmployees}
                    className="text-xs text-brand-400 font-bold hover:underline"
                  >
                    {bulkSelectedEmployees.length === directoryList.length ? 'Clear All' : 'Select All'}
                  </button>
                </div>
                <div className="border border-slate-800 rounded-xl divide-y divide-slate-800/60 max-h-48 overflow-y-auto bg-slate-950/20">
                  {directoryList.map((emp: any) => (
                    <label key={emp.id} className="flex items-center gap-3 p-3 text-sm cursor-pointer hover:bg-slate-800/30">
                      <input
                        type="checkbox"
                        checked={bulkSelectedEmployees.includes(emp.id)}
                        onChange={() => toggleEmployeeSelection(emp.id)}
                        className="rounded border-slate-800 text-brand-600 focus:ring-brand-500"
                      />
                      <div>
                        <span className="font-semibold text-slate-200">{emp.first_name} {emp.last_name}</span>
                        <span className="text-xs text-slate-500 ml-2">({emp.employee_code})</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-800/80 flex-shrink-0">
              <button
                type="submit"
                disabled={bulkMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm"
              >
                {bulkMutation.isPending ? 'Marking...' : 'Log Status'}
              </button>
              <button type="button" onClick={() => setShowBulkModal(false)} className="flex-1 glass-btn-secondary py-2 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Attendance;
