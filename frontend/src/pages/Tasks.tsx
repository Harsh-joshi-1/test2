import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import { CheckSquare, Plus, Clock, MessageSquare, Send } from 'lucide-react';

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  priority: z.enum(['Low', 'Medium', 'High']),
  dueDate: z.string().min(1, 'Due date is required'),
  assignedTo: z.string().min(1, 'Assigned employee is required')
});

type TaskFormValues = z.infer<typeof taskSchema>;

const Tasks: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      priority: 'Medium'
    }
  });

  const isManagerOrAdmin = user ? ['Manager', 'HR/Admin'].includes(user.role_name) : false;

  // 1. Fetch my tasks
  const { data: myTasks = [], isLoading: myTasksLoading } = useQuery({
    queryKey: ['myTasksList'],
    queryFn: async () => {
      const res = await api.get('/tasks/my');
      return res.data?.data || [];
    },
    enabled: !!user,
  });

  // 2. Fetch assigned tasks (Managers)
  const { data: assignedTasks = [], isLoading: assignedTasksLoading } = useQuery({
    queryKey: ['assignedTasksList'],
    queryFn: async () => {
      const res = await api.get('/tasks/assigned');
      return res.data?.data || [];
    },
    enabled: !!user && isManagerOrAdmin,
  });

  // 3. Fetch directory for assignment selector
  const { data: directory = [] } = useQuery({
    queryKey: ['directoryForTaskAssignment'],
    queryFn: async () => {
      const res = await api.get('/directory');
      return res.data?.data || [];
    },
    enabled: !!user && isManagerOrAdmin,
  });

  // 4. Fetch comments for selected task
  const { data: comments = [], refetch: refetchComments } = useQuery({
    queryKey: ['taskComments', selectedTask?.id],
    queryFn: async () => {
      if (!selectedTask) return [];
      const res = await api.get(`/tasks/comments/${selectedTask.id}`);
      return res.data?.data || [];
    },
    enabled: !!selectedTask,
  });

  // Create Task Mutation
  const createTaskMutation = useMutation({
    mutationFn: async (data: TaskFormValues) => {
      const res = await api.post('/tasks', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Task assigned successfully.', 'success');
      setShowCreateModal(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['assignedTasksList'] });
      queryClient.invalidateQueries({ queryKey: ['myTasksList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Failed to create task.', 'error');
    }
  });

  // Update Status Mutation
  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await api.post('/tasks/status', { id, status });
      return res.data;
    },
    onSuccess: (data, variables) => {
      showToast(`Task status set to ${variables.status}`, 'success');
      queryClient.invalidateQueries({ queryKey: ['myTasksList'] });
      queryClient.invalidateQueries({ queryKey: ['assignedTasksList'] });
      if (selectedTask && selectedTask.id === variables.id) {
        setSelectedTask((prev: any) => ({ ...prev, status: variables.status }));
      }
    },
    onError: (err: any) => {
      showToast(err.message || 'Failed to update status.', 'error');
    }
  });

  const onSubmitTask = (values: TaskFormValues) => {
    createTaskMutation.mutate(values);
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedTask) return;

    setPostingComment(true);
    try {
      const res = await api.post('/tasks/comments', {
        taskId: selectedTask.id,
        comment: newComment
      });
      if (res.data?.success) {
        setNewComment('');
        refetchComments();
      }
    } catch (err) {
      showToast('Failed to post comment.', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Tasks Management</h1>
          <p className="text-slate-400 mt-1">Assign deliverables and log progress updates.</p>
        </div>
        {isManagerOrAdmin && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="glass-btn-primary flex items-center justify-center gap-2 self-start"
          >
            <Plus className="w-5 h-5" />
            <span>Assign Task</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-8">
          {/* My Tasks */}
          <div className="glass-card p-6 space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <CheckSquare className="w-5 h-5 text-brand-500" />
              <span>Assigned To Me</span>
            </h2>

            {myTasksLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <div key={i} className="h-16 bg-slate-800/40 rounded-xl animate-pulse" />)}
              </div>
            ) : myTasks.length > 0 ? (
              <div className="space-y-4">
                {myTasks.map((t: any) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTask(t)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all duration-200 ${
                      selectedTask?.id === t.id
                        ? 'border-brand-500 bg-brand-500/5'
                        : 'border-slate-800 bg-slate-900/20 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-200">{t.title}</h4>
                        <p className="text-xs text-slate-400 mt-1">Assigned By: {t.assigned_by_name} • Due: {t.due_date}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        t.status === 'Completed'
                          ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                          : t.status === 'Blocked'
                          ? 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                          : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-12 text-slate-500 text-sm">No tasks assigned to you.</p>
            )}
          </div>

          {/* Assigned by me (Manager) */}
          {isManagerOrAdmin && (
            <div className="glass-card p-6 space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
                <Clock className="w-5 h-5 text-violet-500" />
                <span>Assigned By Me (Review Panel)</span>
              </h2>

              {assignedTasksLoading ? (
                <div className="h-16 bg-slate-800/40 rounded-xl animate-pulse" />
              ) : assignedTasks.length > 0 ? (
                <div className="space-y-4">
                  {assignedTasks.map((t: any) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTask(t)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all duration-200 ${
                        selectedTask?.id === t.id
                          ? 'border-brand-500 bg-brand-500/5'
                          : 'border-slate-800 bg-slate-900/20 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-slate-200">{t.title}</h4>
                          <p className="text-xs text-slate-400 mt-1">Assigned To: {t.assigned_to_name} • Due: {t.due_date}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          t.status === 'Completed'
                            ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                            : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                        }`}>
                          {t.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-12 text-slate-500 text-sm">No tasks assigned by you yet.</p>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Details / Comments */}
        <div className="space-y-6">
          {selectedTask ? (
            <div className="glass-card p-6 space-y-6 flex flex-col min-h-[500px]">
              <div>
                <span className={`glass-badge mb-2 ${
                  selectedTask.priority === 'High'
                    ? 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                    : 'border-slate-700 bg-slate-800 text-slate-300'
                }`}>
                  {selectedTask.priority} Priority
                </span>
                <h3 className="text-xl font-bold text-slate-200">{selectedTask.title}</h3>
                <p className="text-slate-400 text-sm mt-3 leading-relaxed">{selectedTask.description}</p>
              </div>

              {/* Status Updates */}
              <div className="border-t border-slate-800 pt-4 space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Update Progress</h4>
                <div className="grid grid-cols-2 gap-2">
                  {['Not Started', 'In Progress', 'Completed', 'Blocked'].map((status) => (
                    <button
                      key={status}
                      onClick={() => statusMutation.mutate({ id: selectedTask.id, status })}
                      className={`text-xs font-bold py-2 rounded-lg border transition-all duration-200 ${
                        selectedTask.status === status
                          ? 'border-brand-500 bg-brand-500/10 text-white'
                          : 'border-slate-800 bg-slate-900/20 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Comments */}
              <div className="border-t border-slate-800 pt-4 flex-1 flex flex-col justify-between">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <MessageSquare className="w-4 h-4 text-brand-500" />
                  <span>Discussion ({comments.length})</span>
                </h4>

                <div className="flex-1 overflow-y-auto max-h-48 divide-y divide-slate-800/40 space-y-3 pr-1 mb-4">
                  {comments.map((c: any) => (
                    <div key={c.id} className="pt-2 text-xs">
                      <div className="flex items-center gap-2">
                        <img
                          src={c.author_photo || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=50'}
                          alt=""
                          className="w-5 h-5 rounded-full object-cover border border-slate-700"
                        />
                        <span className="font-bold text-slate-300">{c.author_name}</span>
                        <span className="text-[9px] text-slate-500 font-semibold ml-auto">{new Date(c.created_at).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-400 mt-1 pl-7 leading-relaxed">{c.comment}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handlePostComment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 glass-input py-1.5 text-xs bg-slate-950/45"
                    required
                  />
                  <button
                    type="submit"
                    disabled={postingComment}
                    className="p-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white flex items-center justify-center transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="glass-card p-8 text-center text-slate-500 text-sm">Select a task from either board to review.</div>
          )}
        </div>
      </div>

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmitTask)} className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold">Create Task</h3>
              <p className="text-xs text-slate-400 mt-1">Delegate workload coordinates to an employee.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Title</label>
                <input
                  type="text"
                  placeholder="Task title..."
                  {...register('title')}
                  className="w-full glass-input"
                />
                {errors.title && (
                  <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description</label>
                <textarea
                  placeholder="Describe task goals..."
                  {...register('description')}
                  className="w-full glass-input min-h-20 resize-none"
                />
                {errors.description && (
                  <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Priority</label>
                  <select
                    {...register('priority')}
                    className="w-full glass-input bg-slate-950"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Due Date</label>
                  <input
                    type="date"
                    {...register('dueDate')}
                    className="w-full glass-input"
                  />
                  {errors.dueDate && (
                    <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.dueDate.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Assign To</label>
                <select
                  {...register('assignedTo')}
                  className="w-full glass-input bg-slate-950"
                >
                  <option value="">Select Employee...</option>
                  {directory.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.employee_code})</option>
                  ))}
                </select>
                {errors.assignedTo && (
                  <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.assignedTo.message}</p>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={createTaskMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm"
              >
                {createTaskMutation.isPending ? 'Assigning...' : 'Assign Task'}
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

export default Tasks;
