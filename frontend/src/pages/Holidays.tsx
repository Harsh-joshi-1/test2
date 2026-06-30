import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Calendar, Plus, Trash2 } from 'lucide-react';

const Holidays: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');

  const isHR = user?.role_name === 'HR/Admin';

  // 1. Fetch holidays
  const { data: holidays = [], isLoading } = useQuery({
    queryKey: ['holidaysList', selectedYear],
    queryFn: async () => {
      const res = await api.get(`/holidays?year=${selectedYear}`);
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // Create Custom Company Holiday Mutation
  const addHolidayMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/holidays', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Company holiday added successfully.', 'success');
      setShowAddModal(false);
      setName('');
      setDate('');
      queryClient.invalidateQueries({ queryKey: ['holidaysList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Operation failed.', 'error');
    }
  });

  // Delete Holiday Mutation
  const deleteHolidayMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await api.delete(`/holidays/${id}`);
      return res.data;
    },
    onSuccess: () => {
      showToast('Company holiday deleted.', 'success');
      queryClient.invalidateQueries({ queryKey: ['holidaysList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Deletion failed.', 'error');
    }
  });

  const handleCreateCompanyHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !date) return showToast('Name and date are required.', 'warning');
    addHolidayMutation.mutate({ name, date });
  };

  const handleDeleteHoliday = (id: number) => {
    if (window.confirm('Delete this company holiday?')) {
      deleteHolidayMutation.mutate(id);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Holiday Calendar</h1>
          <p className="text-slate-400 mt-1">Review official public and company-specific holidays.</p>
        </div>
        <div className="flex gap-2 self-start">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="glass-input py-2 text-sm bg-slate-950/40"
          >
            {[2025, 2026, 2027].map(yr => (
              <option key={yr} value={yr}>{yr} Calendar</option>
            ))}
          </select>
          {isHR && (
            <button
              onClick={() => setShowAddModal(true)}
              className="glass-btn-primary flex items-center justify-center gap-2 text-sm py-2"
            >
              <Plus className="w-5 h-5" />
              <span>Add Holiday</span>
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map(i => <div key={i} className="h-28 bg-slate-800/40 rounded-2xl" />)}
        </div>
      ) : holidays.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {holidays.map((h: any) => (
            <div
              key={h.id || h.date}
              className={`glass-card p-6 flex items-start gap-4 hover:scale-[1.02] ${
                h.type === 'Company' ? 'border-violet-500/20 bg-violet-950/10' : 'border-slate-800 bg-slate-900/20'
              }`}
            >
              <div className={`p-3 rounded-xl ${
                h.type === 'Company' ? 'bg-violet-500/10 text-violet-400' : 'bg-brand-500/10 text-brand-400'
              }`}>
                <Calendar className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-slate-200 truncate">{h.name}</h4>
                <p className="text-xs text-slate-400 mt-1">{new Date(h.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <span className={`inline-block mt-3 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  h.type === 'Company' ? 'border-violet-500/20 bg-violet-950/40 text-violet-400' : 'border-brand-500/20 bg-brand-950/40 text-brand-400'
                }`}>
                  {h.type} Holiday
                </span>
              </div>
              {isHR && h.type === 'Company' && (
                <button
                  onClick={() => handleDeleteHoliday(h.id)}
                  disabled={deleteHolidayMutation.isPending}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 transition-all self-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-slate-500 py-12 text-center text-sm">No holidays configured for selected year.</p>
      )}

      {/* ADD HOLIDAY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCreateCompanyHoliday} className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold">Add Company Holiday</h3>
              <p className="text-xs text-slate-400 mt-1">Configure company break day for staff registers.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Holiday Name</label>
                <input type="text" placeholder="Diwali break..." value={name} onChange={(e) => setName(e.target.value)} className="w-full glass-input" required />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full glass-input" required />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={addHolidayMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm"
              >
                {addHolidayMutation.isPending ? 'Adding...' : 'Add Holiday'}
              </button>
              <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 glass-btn-secondary py-2 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Holidays;
