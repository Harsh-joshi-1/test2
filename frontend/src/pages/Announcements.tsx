import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { Megaphone, Plus, Calendar, User } from 'lucide-react';

const announcementSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  publishDate: z.string().min(1, 'Publish date is required'),
  expiryDate: z.string().min(1, 'Expiry date is required')
});

type AnnouncementFormValues = z.infer<typeof announcementSchema>;

const Announcements: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [showCreateModal, setShowCreateModal] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementSchema)
  });

  const isHR = user?.role_name === 'HR/Admin';

  // 1. Fetch announcements
  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['announcementsList'],
    queryFn: async () => {
      const res = await api.get('/announcements');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // Create Announcement Mutation
  const createMutation = useMutation({
    mutationFn: async (data: AnnouncementFormValues) => {
      const res = await api.post('/announcements', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Announcement published successfully.', 'success');
      setShowCreateModal(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['announcementsList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Publish failed.', 'error');
    }
  });

  const onSubmitAnnouncement = (values: AnnouncementFormValues) => {
    createMutation.mutate(values);
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Corporate Announcements</h1>
          <p className="text-slate-400 mt-1">Review official notices and communications.</p>
        </div>
        {isHR && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="glass-btn-primary flex items-center justify-center gap-2 self-start"
          >
            <Plus className="w-5 h-5" />
            <span>Publish Notice</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map(i => <div key={i} className="h-28 bg-slate-800/40 rounded-2xl" />)}
        </div>
      ) : announcements.length > 0 ? (
        <div className="space-y-6">
          {announcements.map((a: any) => (
            <div key={a.id} className="glass-card p-6 space-y-4 border-slate-800/80">
              <div className="flex items-start justify-between border-b border-slate-800/60 pb-3">
                <h3 className="text-xl font-bold text-slate-200">{a.title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-semibold mt-1">
                  <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-brand-400" /> {a.creator_name}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-brand-400" /> Published: {a.publish_date}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-brand-400" /> Expires: {a.expiry_date}</span>
                </div>
              </div>
              <p className="text-slate-300 text-sm whitespace-pre-wrap leading-relaxed">{a.description}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center py-12 text-slate-500 text-sm">No announcements published.</p>
      )}

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmitAnnouncement)} className="glass-panel w-full max-w-lg rounded-3xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold">Publish Notice</h3>
              <p className="text-xs text-slate-400 mt-1">Submit notification to all employee feeds.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Title</label>
                <input type="text" placeholder="Title..." {...register('title')} className="w-full glass-input" />
                {errors.title && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.title.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description</label>
                <textarea placeholder="Write announcement text..." {...register('description')} className="w-full glass-input min-h-28 resize-none" />
                {errors.description && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Publish Date</label>
                  <input type="date" {...register('publishDate')} className="w-full glass-input" />
                  {errors.publishDate && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.publishDate.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Expiry Date</label>
                  <input type="date" {...register('expiryDate')} className="w-full glass-input" />
                  {errors.expiryDate && <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.expiryDate.message}</p>}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm"
              >
                {createMutation.isPending ? 'Publishing...' : 'Publish'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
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

export default Announcements;
