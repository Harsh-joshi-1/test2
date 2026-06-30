import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CalendarCheck,
  CalendarDays,
  FileText,
  CheckSquare,
  Users,
  Megaphone,
  Calendar,
  History,
  LogOut,
  User as UserIcon,
  Menu,
  X
} from 'lucide-react';

const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const isRole = (roles: string[]) => roles.includes(user.role_name);

  const links = [
    { to: '/', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/attendance', label: 'Attendance', icon: <CalendarCheck className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/leaves', label: 'Leaves', icon: <CalendarDays className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/tasks', label: 'Tasks', icon: <CheckSquare className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/directory', label: 'Directory', icon: <Users className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/holidays', label: 'Holidays', icon: <Calendar className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/payroll', label: 'Payroll', icon: <FileText className="w-5 h-5" />, roles: ['Employee', 'Finance', 'HR/Admin'] },
    { to: '/announcements', label: 'Announcements', icon: <Megaphone className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
    { to: '/audit-logs', label: 'Audit Logs', icon: <History className="w-5 h-5" />, roles: ['HR/Admin'] },
    { to: '/profile', label: 'My Profile', icon: <UserIcon className="w-5 h-5" />, roles: ['Employee', 'Manager', 'Finance', 'HR/Admin'] },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const activeStyle = "flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 text-white font-medium shadow-md shadow-brand-500/10";
  const inactiveStyle = "flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-slate-800/50 hover:text-white transition-all duration-200";

  const renderLinks = () => (
    <nav className="flex flex-col gap-1.5 mt-6 flex-1">
      {links
        .filter(link => isRole(link.roles))
        .map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => (isActive ? activeStyle : inactiveStyle)}
          >
            {link.icon}
            <span>{link.label}</span>
          </NavLink>
        ))}
    </nav>
  );

  return (
    <>
      <div className="lg:hidden flex items-center justify-between p-4 bg-slate-905 border-b border-slate-800 fixed top-0 left-0 right-0 z-50 bg-slate-950">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center font-bold text-white">G</div>
          <span className="font-bold text-lg tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-violet-400">GREY VOLK</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 text-slate-400 hover:text-white bg-slate-800/40 border border-slate-800 rounded-lg"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <aside className="hidden lg:flex flex-col w-64 h-screen fixed top-0 left-0 bg-slate-950 border-r border-slate-800 p-6 z-40 overflow-y-auto">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center font-bold text-white text-xl shadow-lg shadow-brand-500/20">G</div>
          <div>
            <h1 className="font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-violet-400 leading-none">GREY VOLK</h1>
            <span className="text-[10px] text-slate-500 font-semibold tracking-widest uppercase">INTERNAL HRMS</span>
          </div>
        </div>

        <div className="mt-8 p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 flex items-center gap-3">
          <img
            src={user.photo_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
            alt="profile"
            className="w-10 h-10 rounded-xl object-cover border border-slate-700"
          />
          <div className="overflow-hidden">
            <h4 className="font-medium text-sm truncate">{user.first_name} {user.last_name}</h4>
            <p className="text-xs text-slate-500 truncate font-medium">{user.role_name} • {user.designation}</p>
          </div>
        </div>

        {renderLinks()}

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-all duration-200 mt-auto font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 w-64 bg-slate-950 border-r border-slate-800 p-6 z-50 flex flex-col transition-transform duration-300 lg:hidden pt-20 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderLinks()}

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-all duration-200 mt-auto font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </aside>
    </>
  );
};

export default Navigation;
