import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { Lock, Unlock, Download, Upload, Loader2, CreditCard } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const Payroll: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedCycle, setSelectedCycle] = useState<number | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMonth, setUploadMonth] = useState(6);
  const [uploadYear, setUploadYear] = useState(2026);
  const [uploadDataStr, setUploadDataStr] = useState('');
  const [pdfGenerating, setPdfGenerating] = useState(false);

  const isFinance = user?.role_name === 'Finance';
  const isHR = user?.role_name === 'HR/Admin';

  // 1. Fetch Cycles
  const { data: cycles = [] } = useQuery({
    queryKey: ['payrollCyclesList'],
    queryFn: async () => {
      const res = await api.get('/payroll/cycles');
      return res.data?.data || [];
    },
    enabled: !!user && (isFinance || isHR),
  });

  // Automatically select first cycle if not set
  if (cycles.length > 0 && selectedCycle === null) {
    setSelectedCycle(cycles[0].id);
  }

  // 2. Fetch records for selected cycle
  const { data: records = [], isLoading: recordsLoading } = useQuery({
    queryKey: ['cycleRecords', selectedCycle],
    queryFn: async () => {
      const res = await api.get(`/payroll/records/${selectedCycle}`);
      return res.data?.data || [];
    },
    enabled: !!user && (isFinance || isHR) && selectedCycle !== null,
  });

  // 3. Employee Fetch personal payslip (try cycle ID 1 first, or configure)
  const { data: myPayslip = null, isLoading: myPayslipLoading } = useQuery({
    queryKey: ['myPayslipStatement', selectedCycle || 1],
    queryFn: async () => {
      const res = await api.get(`/payroll/my/${selectedCycle || 1}`);
      return res.data?.data || null;
    },
    enabled: !!user && !isFinance && !isHR,
    retry: false,
  });

  // Upload Mutation
  const uploadMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/payroll/upload', data);
      return res.data;
    },
    onSuccess: () => {
      showToast('Payroll data uploaded successfully as Draft.', 'success');
      setShowUploadModal(false);
      setUploadDataStr('');
      queryClient.invalidateQueries({ queryKey: ['payrollCyclesList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Upload failed.', 'error');
    }
  });

  // Lock Mutation
  const lockMutation = useMutation({
    mutationFn: async (cycleId: number) => {
      const res = await api.post(`/payroll/lock/${cycleId}`);
      return res.data;
    },
    onSuccess: () => {
      showToast('Payroll cycle locked successfully. It is now immutable.', 'success');
      queryClient.invalidateQueries({ queryKey: ['payrollCyclesList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Failed to lock cycle.', 'error');
    }
  });

  // Release Mutation
  const releaseMutation = useMutation({
    mutationFn: async (cycleId: number) => {
      const res = await api.post(`/payroll/release/${cycleId}`);
      return res.data;
    },
    onSuccess: () => {
      showToast('Payslips released to employees successfully.', 'success');
      queryClient.invalidateQueries({ queryKey: ['payrollCyclesList'] });
    },
    onError: (err: any) => {
      showToast(err.message || 'Release failed.', 'error');
    }
  });

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadDataStr) return showToast('Please paste data.', 'warning');
    
    // Parse CSV: employee_id,basic_salary,hra,allowances,bonus,pf,tax,other_deductions
    const lines = uploadDataStr.trim().split('\n');
    const parsed = lines.map(line => {
      const parts = line.split(',');
      return {
        employee_id: parts[0]?.trim(),
        basic_salary: Number(parts[1]?.trim() || 0),
        hra: Number(parts[2]?.trim() || 0),
        allowances: Number(parts[3]?.trim() || 0),
        bonus: Number(parts[4]?.trim() || 0),
        pf: Number(parts[5]?.trim() || 0),
        tax: Number(parts[6]?.trim() || 0),
        other_deductions: Number(parts[7]?.trim() || 0)
      };
    });

    uploadMutation.mutate({
      month: uploadMonth,
      year: uploadYear,
      records: parsed
    });
  };

  const downloadPayslipPdf = async () => {
    const element = document.getElementById('payslip-template');
    if (!element) return;
    
    setPdfGenerating(true);
    try {
      const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const statement = myPayslip || {};
      pdf.save(`payslip-${statement.employee_code || 'statement'}-${statement.month || 'M'}-${statement.year || 'Y'}.pdf`);
      showToast('Payslip PDF downloaded successfully.', 'success');
    } catch (err) {
      showToast('Failed to generate PDF.', 'error');
    } finally {
      setPdfGenerating(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8 pt-16 lg:pt-0 pb-12 bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Payroll Registry</h1>
          <p className="text-slate-400 mt-1">Review locked cycle ledgers and download statements.</p>
        </div>
        {isFinance && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="glass-btn-primary flex items-center justify-center gap-2 self-start"
          >
            <Upload className="w-5 h-5" />
            <span>Upload Payroll Cycle</span>
          </button>
        )}
      </div>

      {/* Finance / Admin View */}
      {(isFinance || isHR) ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Cycle select sidebar */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-md font-bold uppercase tracking-wider text-slate-400">Select Cycle</h3>
            <div className="flex flex-col gap-2">
              {cycles.map((c: any) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCycle(c.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 ${
                    selectedCycle === c.id
                      ? 'border-brand-500 bg-brand-500/10 text-white font-bold'
                      : 'border-slate-800 bg-slate-900/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>{c.month}/{c.year}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                      c.is_locked ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400' : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                    }`}>
                      {c.is_locked ? 'Locked' : 'Draft'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Records Panel */}
          <div className="lg:col-span-3 glass-card p-6 space-y-6">
            {selectedCycle !== null ? (
              <>
                {(() => {
                  const cyc = cycles.find((c: any) => c.id === selectedCycle);
                  if (!cyc) return null;
                  return (
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-slate-900/60 border border-slate-800 rounded-2xl gap-4">
                      <div>
                        <h3 className="font-bold text-slate-200">Cycle Status: {cyc.is_locked ? 'Locked (Immutable)' : 'Active Draft'}</h3>
                        <p className="text-xs text-slate-400 mt-1">
                          {cyc.is_locked ? 'Released payslips are visible to employees.' : 'Review and lock cycle to freeze calculations.'}
                        </p>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        {!cyc.is_locked && isFinance && (
                          <button
                            onClick={() => lockMutation.mutate(cyc.id)}
                            disabled={lockMutation.isPending}
                            className="flex-1 sm:flex-none px-4 py-2 bg-amber-600/20 border border-amber-500/30 hover:bg-amber-600/35 text-amber-400 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                          >
                            <Lock className="w-4 h-4" />
                            Lock Payroll
                          </button>
                        )}
                        {cyc.is_locked && isFinance && (
                          <button
                            onClick={() => releaseMutation.mutate(cyc.id)}
                            disabled={releaseMutation.isPending}
                            className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600/20 border border-emerald-500/30 hover:bg-emerald-600/35 text-emerald-400 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                          >
                            <Unlock className="w-4 h-4" />
                            Release Slips
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase text-xs">
                        <th className="pb-3">Code</th>
                        <th className="pb-3">Employee</th>
                        <th className="pb-3">Basic</th>
                        <th className="pb-3">HRA</th>
                        <th className="pb-3">Allowances</th>
                        <th className="pb-3">Bonus</th>
                        <th className="pb-3">Deductions</th>
                        <th className="pb-3">Net Salary</th>
                        <th className="pb-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {records.map((r: any) => (
                        <tr key={r.id}>
                          <td className="py-4 font-mono font-bold text-xs">{r.employee_code}</td>
                          <td className="py-4 font-medium text-slate-200">{r.first_name} {r.last_name}</td>
                          <td className="py-4">₹{Number(r.basic_salary).toLocaleString('en-IN')}</td>
                          <td className="py-4">₹{Number(r.hra).toLocaleString('en-IN')}</td>
                          <td className="py-4">₹{Number(r.allowances).toLocaleString('en-IN')}</td>
                          <td className="py-4">₹{Number(r.bonus).toLocaleString('en-IN')}</td>
                          <td className="py-4 text-rose-400">₹{Number(Number(r.pf) + Number(r.tax) + Number(r.other_deductions)).toLocaleString('en-IN')}</td>
                          <td className="py-4 font-bold text-emerald-400">₹{Number(r.net_salary).toLocaleString('en-IN')}</td>
                          <td className="py-4">
                            <span className={`glass-badge ${
                              r.status === 'Released'
                                ? 'border-emerald-500/20 bg-emerald-950/40 text-emerald-400'
                                : 'border-amber-500/20 bg-amber-950/40 text-amber-400'
                            }`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-slate-500">Please select or upload a payroll cycle.</div>
            )}
          </div>
        </div>
      ) : (
        // Employee View
        <div className="space-y-6">
          <div className="flex gap-2 max-w-sm mx-auto justify-center mb-4">
            {[1, 2].map(id => (
              <button
                key={id}
                onClick={() => setSelectedCycle(id)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all ${
                  (selectedCycle || 1) === id
                    ? 'border-brand-500 bg-brand-500/10 text-white'
                    : 'border-slate-800 bg-slate-900/20 text-slate-400'
                }`}
              >
                Cycle {id === 1 ? 'May 2026' : 'June 2026'}
              </button>
            ))}
          </div>

          {myPayslipLoading ? (
            <div className="h-48 bg-slate-800/40 rounded-3xl animate-pulse max-w-4xl mx-auto" />
          ) : myPayslip ? (
            <div className="space-y-6 max-w-4xl mx-auto">
              <div className="flex justify-end gap-3 no-print">
                <button
                  onClick={downloadPayslipPdf}
                  disabled={pdfGenerating}
                  className="glass-btn-primary flex items-center justify-center gap-2 text-sm"
                >
                  {pdfGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                  <span>Download Payslip PDF</span>
                </button>
              </div>

              {/* PDF Statement Template */}
              <div
                id="payslip-template"
                className="bg-white text-slate-900 p-8 rounded-3xl border border-slate-200 shadow-2xl space-y-8 font-sans print-card w-full"
              >
                <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6">
                  <div>
                    <h2 className="text-3xl font-black tracking-widest text-slate-900">GREY VOLK</h2>
                    <p className="text-xs text-slate-500 font-semibold mt-1">Corporate HQ: New Delhi, India</p>
                  </div>
                  <div className="text-right">
                    <h3 className="text-lg font-bold text-slate-800">SALARY STATEMENT</h3>
                    <p className="text-xs text-slate-500 font-semibold mt-1">Cycle: Month {myPayslip.month} / {myPayslip.year}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 text-sm">
                  <div className="space-y-2">
                    <p><span className="font-bold text-slate-500">Employee Code:</span> <span className="font-semibold text-slate-800">{myPayslip.employee_code}</span></p>
                    <p><span className="font-bold text-slate-500">Name:</span> <span className="font-semibold text-slate-800">{myPayslip.first_name} {myPayslip.last_name}</span></p>
                    <p><span className="font-bold text-slate-500">Designation:</span> <span className="font-semibold text-slate-800">{myPayslip.designation}</span></p>
                  </div>
                  <div className="space-y-2 text-right">
                    <p><span className="font-bold text-slate-500">Bank Name:</span> <span className="font-semibold text-slate-800">{myPayslip.bank_name || 'N/A'}</span></p>
                    <p><span className="font-bold text-slate-500">Account No:</span> <span className="font-semibold text-slate-800">{myPayslip.bank_account_no || 'N/A'}</span></p>
                    <p><span className="font-bold text-slate-500">IFSC Code:</span> <span className="font-semibold text-slate-800">{myPayslip.bank_ifsc || 'N/A'}</span></p>
                  </div>
                </div>

                {/* Earnings */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden mt-6">
                  <table className="w-full text-left text-sm text-slate-800">
                    <thead className="bg-slate-100 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-4">Earnings Breakdown</th>
                        <th className="p-4 text-right">Amount (INR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-4 font-medium">Basic Salary</td>
                        <td className="p-4 text-right font-semibold">₹{Number(myPayslip.basic_salary).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium">HRA</td>
                        <td className="p-4 text-right font-semibold">₹{Number(myPayslip.hra).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium">Allowances</td>
                        <td className="p-4 text-right font-semibold">₹{Number(myPayslip.allowances).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium">Bonus</td>
                        <td className="p-4 text-right font-semibold">₹{Number(myPayslip.bonus).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr className="bg-slate-50 font-bold">
                        <td className="p-4">Total Earnings (A)</td>
                        <td className="p-4 text-right">₹{Number(Number(myPayslip.basic_salary) + Number(myPayslip.hra) + Number(myPayslip.allowances) + Number(myPayslip.bonus)).toLocaleString('en-IN')}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Deductions */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden mt-6">
                  <table className="w-full text-left text-sm text-slate-800">
                    <thead className="bg-slate-100 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-4">Deductions Breakdown</th>
                        <th className="p-4 text-right">Amount (INR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-4 font-medium">Provident Fund (PF)</td>
                        <td className="p-4 text-right font-semibold text-rose-600">₹{Number(myPayslip.pf).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium">Tax Deductions</td>
                        <td className="p-4 text-right font-semibold text-rose-600">₹{Number(myPayslip.tax).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium">Other Deductions</td>
                        <td className="p-4 text-right font-semibold text-rose-600">₹{Number(myPayslip.other_deductions).toLocaleString('en-IN')}</td>
                      </tr>
                      <tr className="bg-slate-50 font-bold">
                        <td className="p-4">Total Deductions (B)</td>
                        <td className="p-4 text-right text-rose-600">₹{Number(Number(myPayslip.pf) + Number(myPayslip.tax) + Number(myPayslip.other_deductions)).toLocaleString('en-IN')}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-between items-center bg-slate-900 text-white p-6 rounded-2xl mt-6">
                  <div>
                    <h4 className="font-bold text-sm tracking-wide uppercase text-slate-400">Net Salary Payable (A - B)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 font-semibold">Credited to registered bank account</p>
                  </div>
                  <h3 className="text-3xl font-black text-emerald-400">₹{Number(myPayslip.net_salary).toLocaleString('en-IN')}</h3>
                </div>

                <div className="pt-6 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500 font-semibold">
                  <p>This is a computer generated document and does not require physical signature.</p>
                  <p>HR Department, Grey Volk</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-8 text-center text-slate-500 space-y-2 max-w-md mx-auto mt-12">
              <CreditCard className="w-12 h-12 text-slate-700 mx-auto" />
              <h3 className="font-bold text-slate-400">No Payslip Released</h3>
              <p className="text-sm">Your payslips for the recent cycles are either drafts or not yet generated.</p>
            </div>
          )}
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleUploadSubmit} className="glass-panel w-full max-w-lg rounded-3xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold">Upload Payroll Data</h3>
              <p className="text-xs text-slate-400 mt-1">Paste CSV formatting containing complete columns</p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Month</label>
                  <select
                    value={uploadMonth}
                    onChange={(e) => setUploadMonth(Number(e.target.value))}
                    className="w-full glass-input bg-slate-950"
                  >
                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                      <option key={m} value={m}>Month {m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Year</label>
                  <input
                    type="number"
                    value={uploadYear}
                    onChange={(e) => setUploadYear(Number(e.target.value))}
                    className="w-full glass-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Paste Records</label>
                <p className="text-[10px] text-slate-500 mb-2">
                  Format: `employee_id,basic_salary,hra,allowances,bonus,pf,tax,other_deductions`<br/>
                  Example:<br/>
                  `e4444444-4444-4444-4444-444444444444,60000,20000,10000,5000,3000,2000,0`
                </p>
                <textarea
                  placeholder="Paste CSV lines..."
                  value={uploadDataStr}
                  onChange={(e) => setUploadDataStr(e.target.value)}
                  className="w-full glass-input min-h-36 font-mono text-xs"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={uploadMutation.isPending}
                className="flex-1 glass-btn-primary py-2 text-sm flex items-center justify-center gap-2"
              >
                {uploadMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Upload Draft'}
              </button>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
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

export default Payroll;
