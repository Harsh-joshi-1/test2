import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Lock, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';
import api from '../services/api';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

type LoginFormValues = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema)
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      showToast('Welcome back to Grey Volk!', 'success');
      navigate('/');
    } catch (err: any) {
      showToast(err.message || 'Login failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailVal = (document.getElementById('reset-email') as HTMLInputElement)?.value;
    if (!emailVal) return showToast('Please enter your email.', 'warning');
    
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: emailVal });
      if (res.data?.success) {
        setResetToken(res.data.data.token);
        showToast('Password reset token generated (Mock Mode)! Please enter your new password.', 'info');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to request reset.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      return showToast('Password must be at least 6 characters.', 'warning');
    }
    
    setSubmitting(true);
    try {
      const res = await api.post('/auth/reset-password', { token: resetToken, newPassword });
      if (res.data?.success) {
        showToast('Password updated successfully! Please sign in.', 'success');
        setForgotMode(false);
        setResetToken('');
        setNewPassword('');
      }
    } catch (err: any) {
      showToast(err.message || 'Reset failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 overflow-hidden bg-slate-900">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-brand-500/10 blur-[120px] animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-500/10 blur-[120px] animate-pulse-slow"></div>

      <div className="w-full max-w-md z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center font-bold text-white text-3xl shadow-xl shadow-brand-500/20 mx-auto mb-4">
            G
          </div>
          <h2 className="text-3xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-brand-300 to-violet-400">
            GREY VOLK
          </h2>
          <p className="text-slate-400 text-sm mt-1 font-medium">Internal Management System</p>
        </div>

        <div className="glass-panel rounded-3xl p-8 shadow-2xl relative border-slate-800/80">
          {!forgotMode ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <h3 className="text-xl font-bold">Sign In</h3>
                <p className="text-slate-400 text-xs mt-1">Enter corporate credentials to access HRMS</p>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                  <input
                    type="email"
                    placeholder="Corporate Email"
                    {...register('email')}
                    className="w-full glass-input pl-12"
                  />
                  {errors.email && (
                    <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.email.message}</p>
                  )}
                </div>

                <div className="relative">
                  <Lock className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    {...register('password')}
                    className="w-full glass-input pl-12 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-3.5 text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                  {errors.password && (
                    <p className="text-xs text-rose-400 mt-1 font-semibold">{errors.password.message}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Default: password123</span>
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="text-brand-400 hover:text-brand-300 font-semibold"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full glass-btn-primary flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Access Dashboard'}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold">Reset Password</h3>
                <p className="text-slate-400 text-xs mt-1">Provide your email address to update credentials</p>
              </div>

              {!resetToken ? (
                <form onSubmit={handleForgotPassword} className="space-y-5">
                  <div className="relative">
                    <Mail className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                    <input
                      type="email"
                      id="reset-email"
                      placeholder="Corporate Email"
                      className="w-full glass-input pl-12"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full glass-btn-primary flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Get Reset Token'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-5">
                  <div className="relative">
                    <Lock className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                    <input
                      type="password"
                      placeholder="Enter New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full glass-input pl-12"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full glass-btn-primary flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Update Password'}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setResetToken('');
                }}
                className="w-full glass-btn-secondary"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
