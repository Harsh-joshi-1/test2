import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { History, Eye, EyeOff } from 'lucide-react';

const AuditLogs: React.FC = () => {
  const { user } = useAuth();
  const [expandedLog, setExpandedLog] = useState<number | null>(null);

  // 1. Fetch Audit Logs
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['auditLogsTrail'],
    queryFn: async () => {
      const res = await api.get('/audit-logs');
      return res.data?.data || [];
    },
    enabled: !!user && user?.role_name === 'HR/Admin',
  });

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Security Audit Logs</h1>
        <p className="text-slate-400 mt-1">Review system logs, payroll changes, and employee registry updates.</p>
      </div>

      <div className="glass-card p-6 space-y-4">
        <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
          <History className="w-5 h-5 text-brand-500" />
          <span>Security Trail</span>
        </h3>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-14 bg-slate-800/40 rounded-xl animate-pulse" />)}
          </div>
        ) : logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase text-xs">
                  <th className="pb-3">Timestamp</th>
                  <th className="pb-3">Operator</th>
                  <th className="pb-3">Action</th>
                  <th className="pb-3">Details</th>
                  <th className="pb-3">IP Address</th>
                  <th className="pb-3 text-right">Data Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {logs.map((log: any) => (
                  <React.Fragment key={log.id}>
                    <tr className="hover:bg-slate-900/10 text-xs">
                      <td className="py-4 font-mono text-slate-400">{new Date(log.created_at).toLocaleString()}</td>
                      <td className="py-4 font-semibold text-slate-300">{log.user_name || 'System'}</td>
                      <td className="py-4">
                        <span className={`glass-badge ${
                          log.action.includes('ERROR') || log.action.includes('DELETE')
                            ? 'border-rose-500/20 bg-rose-950/40 text-rose-400'
                            : log.action.includes('LOCK') || log.action.includes('RELEASE')
                            ? 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                            : 'border-brand-500/20 bg-brand-950/40 text-brand-400'
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-4 text-slate-300 font-medium max-w-xs truncate" title={log.details}>
                        {log.details}
                      </td>
                      <td className="py-4 font-mono text-slate-500">{log.ip_address || '127.0.0.1'}</td>
                      <td className="py-4 text-right">
                        {(log.previous_value || log.new_value) ? (
                          <button
                            onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                            className="text-xs font-bold text-brand-400 hover:text-brand-300 inline-flex items-center gap-1"
                          >
                            {expandedLog === log.id ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{expandedLog === log.id ? 'Hide' : 'Inspect'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-600 text-xs">-</span>
                        )}
                      </td>
                    </tr>
                    {expandedLog === log.id && (
                      <tr>
                        <td colSpan={6} className="bg-slate-950/40 p-4 border border-slate-800/80 rounded-2xl">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                            <div className="space-y-1">
                              <p className="text-slate-500 font-bold uppercase tracking-wider">Before Change</p>
                              <pre className="p-3 bg-slate-950 border border-slate-850 rounded-xl overflow-x-auto text-slate-300">
                                {log.previous_value ? JSON.stringify(log.previous_value, null, 2) : 'null'}
                              </pre>
                            </div>
                            <div className="space-y-1">
                              <p className="text-slate-500 font-bold uppercase tracking-wider">After Change</p>
                              <pre className="p-3 bg-slate-950 border border-slate-850 rounded-xl overflow-x-auto text-emerald-400">
                                {log.new_value ? JSON.stringify(log.new_value, null, 2) : 'null'}
                              </pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500 py-12 text-center text-sm">No audit logs found.</p>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
