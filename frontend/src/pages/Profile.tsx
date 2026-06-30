import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { User, Phone, Briefcase, CreditCard, Heart, Save } from 'lucide-react';

const profileSchema = z.object({
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  photo_url: z.string().url('Please enter a valid URL').or(z.literal('')),
  emergency_contact_name: z.string().min(1, 'Emergency contact name is required'),
  emergency_contact_phone: z.string().min(10, 'Emergency contact phone must be at least 10 digits'),
  bank_name: z.string().min(1, 'Bank name is required'),
  bank_account_no: z.string().min(5, 'Account number is required'),
  bank_ifsc: z.string().min(5, 'IFSC code is required'),
  address: z.string().min(5, 'Address is required')
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const Profile: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      phone: user?.phone || '',
      photo_url: user?.photo_url || '',
      emergency_contact_name: user?.emergency_contact_name || '',
      emergency_contact_phone: user?.emergency_contact_phone || '',
      bank_name: user?.bank_name || '',
      bank_account_no: user?.bank_account_no || '',
      bank_ifsc: user?.bank_ifsc || '',
      address: user?.address || ''
    }
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      const res = await api.put('/auth/profile', values);
      return res.data;
    },
    onSuccess: () => {
      showToast('Profile settings updated successfully.', 'success');
      refreshProfile();
    },
    onError: (err: any) => {
      showToast(err.message || 'Update failed.', 'error');
    }
  });

  const onSubmitProfile = (values: ProfileFormValues) => {
    updateMutation.mutate(values);
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 max-w-4xl mx-auto bg-slate-900">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">My Profile Settings</h1>
        <p className="text-slate-400 mt-1">Review corporate data and update personal records.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-6">
        {/* Header Profile Card */}
        <div className="glass-card p-6 flex flex-col sm:flex-row items-center gap-6">
          <img
            src={user.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
            alt=""
            className="w-24 h-24 rounded-2xl object-cover border-2 border-slate-800 shadow-xl flex-shrink-0"
          />
          <div className="text-center sm:text-left space-y-1">
            <span className="font-mono text-xs text-slate-500 font-bold tracking-widest uppercase">{user.employee_code}</span>
            <h2 className="text-2xl font-extrabold text-slate-200">{user.first_name} {user.last_name}</h2>
            <p className="text-brand-400 text-sm font-semibold">{user.designation} • {user.role_name}</p>
          </div>
          <div className="sm:ml-auto w-full sm:w-auto">
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="w-full glass-btn-primary flex items-center justify-center gap-2 py-2"
            >
              <Save className="w-4 h-4" />
              <span>{updateMutation.isPending ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Corporate Details */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <Briefcase className="w-5 h-5 text-brand-500" />
              <span>Corporate Details</span>
            </h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Corporate Email</p>
                <p className="font-semibold text-slate-300 mt-1">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Joining Date</p>
                <p className="font-semibold text-slate-300 mt-1">{user.joining_date ? new Date(user.joining_date).toLocaleDateString() : 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Department</p>
                <p className="font-semibold text-slate-300 mt-1">{user.department_name || 'HR/Executive Office'}</p>
              </div>
            </div>
          </div>

          {/* Contact details */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <Phone className="w-5 h-5 text-violet-500" />
              <span>Contact Details</span>
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Phone Number</label>
                <input type="text" {...register('phone')} className="w-full glass-input" />
                {errors.phone && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.phone.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Photo URL</label>
                <input type="text" {...register('photo_url')} className="w-full glass-input" />
                {errors.photo_url && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.photo_url.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Address</label>
                <input type="text" {...register('address')} className="w-full glass-input" />
                {errors.address && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.address.message}</p>}
              </div>
            </div>
          </div>

          {/* Emergency details */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <Heart className="w-5 h-5 text-fuchsia-500" />
              <span>Emergency Contact</span>
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Contact Name</label>
                <input type="text" {...register('emergency_contact_name')} className="w-full glass-input" />
                {errors.emergency_contact_name && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.emergency_contact_name.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Contact Phone</label>
                <input type="text" {...register('emergency_contact_phone')} className="w-full glass-input" />
                {errors.emergency_contact_phone && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.emergency_contact_phone.message}</p>}
              </div>
            </div>
          </div>

          {/* Bank details */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <CreditCard className="w-5 h-5 text-emerald-500" />
              <span>Bank Account Details</span>
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Bank Name</label>
                <input type="text" {...register('bank_name')} className="w-full glass-input" />
                {errors.bank_name && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.bank_name.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-500 font-bold uppercase mb-1">Account Number</label>
                  <input type="text" {...register('bank_account_no')} className="w-full glass-input" />
                  {errors.bank_account_no && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.bank_account_no.message}</p>}
                </div>
                <div>
                  <label className="block text-xs text-slate-500 font-bold uppercase mb-1">IFSC Code</label>
                  <input type="text" {...register('bank_ifsc')} className="w-full glass-input" />
                  {errors.bank_ifsc && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.bank_ifsc.message}</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Profile;
