import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { Users, Search, Plus, Filter, Mail, Phone, Calendar } from 'lucide-react';

const registerSchema = z.object({
  employee_code: z.string().min(3, 'Employee code is required'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role_id: z.string().min(1),
  department_id: z.string().optional(),
  designation: z.string().min(1, 'Designation is required'),
  joining_date: z.string().min(1, 'Joining date is required'),
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  address: z.string().min(5, 'Address is required')
});

type RegisterFormValues = z.infer<typeof registerSchema>;

const Directory: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role_id: '1'
    }
  });

  const isHR = user?.role_name === 'HR/Admin';

  // 1. Fetch directory
  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['directoryList', searchQuery, selectedDept],
    queryFn: async () => {
      const res = await api.get('/directory', {
        params: {
          search: searchQuery || undefined,
          departmentId: selectedDept || undefined
        }
      });
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // Create Employee Mutation
  const registerMutation = useMutation({
    mutationFn: async (data: RegisterFormValues) => {
      const res = await api.post('/directory/create', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Employee registered successfully.', 'success');
      setShowAddModal(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['directoryList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Registration failed.', 'error');
    }
  });

  const onSubmitRegister = (values: RegisterFormValues) => {
    registerMutation.mutate(values);
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Staff Directory</h1>
          <p className="text-slate-400 mt-1">Browse corporate contacts and reporting structures.</p>
        </div>
        {isHR && (
          <button
            onClick={() => setShowAddModal(true)}
            className="glass-btn-primary flex items-center justify-center gap-2 self-start"
          >
            <Plus className="w-5 h-5" />
            <span>Add Employee</span>
          </button>
        )}
      </div>

      {/* Filter panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name or code..."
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
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="h-48 bg-slate-800/40 rounded-2xl animate-pulse" />)}
        </div>
      ) : employees.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {employees.map((emp: any) => (
            <div key={emp.id} className="glass-card p-6 flex flex-col items-center text-center space-y-4">
              <img
                src={emp.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                alt=""
                className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-800 shadow-xl"
              />
              <div>
                <span className="font-mono text-[10px] text-slate-500 font-bold tracking-widest uppercase">{emp.employee_code}</span>
                <h4 className="text-lg font-bold text-slate-200">{emp.first_name} {emp.last_name}</h4>
                <p className="text-xs text-brand-400 font-semibold">{emp.designation} • {emp.department_name || 'No Dept'}</p>
              </div>

              <div className="w-full pt-4 border-t border-slate-800/60 space-y-2 text-xs text-left text-slate-400">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-500 flex-shrink-0" />
                  <span className="truncate">{emp.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-500 flex-shrink-0" />
                  <span>{emp.phone}</span>
                </div>
                {emp.manager_name && (
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    <span className="truncate">Manager: {emp.manager_name}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
                  <span>Joined: {new Date(emp.joining_date).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-slate-500 text-sm">No employees match filters.</div>
      )}

      {/* REGISTER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmitRegister)} className="glass-panel w-full max-w-2xl rounded-3xl p-6 space-y-6 flex flex-col max-h-[90vh]">
            <div>
              <h3 className="text-xl font-bold">Register Employee</h3>
              <p className="text-xs text-slate-400 mt-1">Create corporate credential record for new hire.</p>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Employee Code</label>
                  <input type="text" placeholder="GV-005" {...register('employee_code')} className="w-full glass-input" />
                  {errors.employee_code && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.employee_code.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                  <input type="email" placeholder="name@greyvolk.com" {...register('email')} className="w-full glass-input" />
                  {errors.email && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.email.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">First Name</label>
                  <input type="text" placeholder="John" {...register('first_name')} className="w-full glass-input" />
                  {errors.first_name && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.first_name.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Last Name</label>
                  <input type="text" placeholder="Doe" {...register('last_name')} className="w-full glass-input" />
                  {errors.last_name && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.last_name.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password</label>
                  <input type="password" placeholder="password123" {...register('password')} className="w-full glass-input" />
                  {errors.password && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.password.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Phone Number</label>
                  <input type="text" placeholder="9876543210" {...register('phone')} className="w-full glass-input" />
                  {errors.phone && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.phone.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Role</label>
                  <select {...register('role_id')} className="w-full glass-input bg-slate-950">
                    <option value="1">Employee</option>
                    <option value="2">Manager</option>
                    <option value="3">Finance</option>
                    <option value="4">HR/Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department</label>
                  <select {...register('department_id')} className="w-full glass-input bg-slate-950">
                    <option value="">Select Department...</option>
                    <option value="1">Engineering</option>
                    <option value="2">Human Resources</option>
                    <option value="3">Finance</option>
                    <option value="4">Operations</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Designation</label>
                  <input type="text" placeholder="Associate Engineer" {...register('designation')} className="w-full glass-input" />
                  {errors.designation && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.designation.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Joining Date</label>
                  <input type="date" {...register('joining_date')} className="w-full glass-input" />
                  {errors.joining_date && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.joining_date.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Address</label>
                <input type="text" placeholder="123 Street Lane, City, State" {...register('address')} className="w-full glass-input" />
                {errors.address && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.address.message}</p>}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-800/80 flex-shrink-0">
              <button
                type="submit"
                disabled={registerMutation.isPending}
                className="flex-1 glass-btn-primary py-2.5 text-sm"
              >
                {registerMutation.isPending ? 'Registering...' : 'Register Hire'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  reset();
                }}
                className="flex-1 glass-btn-secondary py-2.5 text-sm"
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

export default Directory;
