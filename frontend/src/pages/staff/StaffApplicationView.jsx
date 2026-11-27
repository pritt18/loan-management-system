import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { TimelineView } from '../../components/common/TimelineView';
import { DocumentPreviewModal } from '../../components/common/DocumentPreviewModal';
import {
  CreditCard,
  User,
  Briefcase,
  FileText,
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Send,
  Eye,
  Download,
  ArrowLeft,
  Clock,
  Sparkles,
  Check,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import api from '../../api/client';

export const StaffApplicationView = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [application, setApplication] = useState(null);
  const [repaymentSchedule, setRepaymentSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  // Eligibility evaluation state
  const [evaluating, setEvaluating] = useState(false);

  // Officer review action state
  const [officerRec, setOfficerRec] = useState('RECOMMENDED_APPROVAL');
  const [officerNotes, setOfficerNotes] = useState('');
  const [submittingOfficerReview, setSubmittingOfficerReview] = useState(false);

  // Admin decision action state
  const [adminDecision, setAdminDecision] = useState('APPROVED');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [submittingAdminDecision, setSubmittingAdminDecision] = useState(false);

  // Admin EMI status toggle
  const [updatingEmi, setUpdatingEmi] = useState(null);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/loans/${id}`);
      setApplication(res.data.data.application);
      setRepaymentSchedule(res.data.data.repaymentSchedule);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleRunEligibility = async () => {
    setEvaluating(true);
    setError('');
    try {
      const res = await api.post(`/loans/${id}/eligibility-check`);
      setApplication((prev) => ({
        ...prev,
        eligibilityCheck: res.data.data.eligibilityCheck,
      }));
      setActionSuccess('Deterministic eligibility rules evaluated successfully.');
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to evaluate eligibility');
    } finally {
      setEvaluating(false);
    }
  };

  const handleSubmitOfficerReview = async (e) => {
    e.preventDefault();
    if (!officerNotes.trim()) {
      setError('Please provide detailed review notes');
      return;
    }

    setSubmittingOfficerReview(true);
    setError('');
    try {
      await api.post(`/loans/${id}/officer-review`, {
        recommendation: officerRec,
        notes: officerNotes,
      });
      setActionSuccess(`Officer recommendation submitted as ${officerRec.replace('_', ' ')}.`);
      setOfficerNotes('');
      fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingOfficerReview(false);
    }
  };

  const handleSubmitAdminDecision = async (e) => {
    e.preventDefault();
    if (!adminRemarks.trim()) {
      setError('Please provide administrative remarks');
      return;
    }

    setSubmittingAdminDecision(true);
    setError('');
    try {
      await api.post(`/loans/${id}/admin-decision`, {
        decision: adminDecision,
        remarks: adminRemarks,
      });
      setActionSuccess(`Application officially ${adminDecision}.`);
      setAdminRemarks('');
      fetchDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record administrative decision');
    } finally {
      setSubmittingAdminDecision(false);
    }
  };

  const handleUpdateEmiStatus = async (installmentNumber, currentStatus) => {
    const newStatus = currentStatus === 'PAID' ? 'PENDING' : 'PAID';
    setUpdatingEmi(installmentNumber);
    try {
      const res = await api.patch(`/loans/${id}/installments/${installmentNumber}`, {
        status: newStatus,
        remarks: `Updated by Admin (${user.name}) on ${new Date().toLocaleDateString()}`,
      });
      setRepaymentSchedule(res.data.data.schedule);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update installment');
    } finally {
      setUpdatingEmi(null);
    }
  };

  const handleDownloadCsv = () => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    window.open(`${apiBase}/api/v1/loans/${id}/export`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500 font-medium">Opening underwriting file...</p>
        </div>
      </div>
    );
  }

  if (error && !application) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl mb-4 text-sm font-medium">
          {error}
        </div>
        <Link
          to={user?.role === 'ADMIN' ? '/admin/pipeline' : '/officer/queue'}
          className="inline-flex items-center gap-2 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Queue
        </Link>
      </div>
    );
  }

  const p = application?.personalDetails || {};
  const l = application?.loanDetails || {};
  const i = application?.incomeDetails || {};
  const isApproved = application?.status === 'APPROVED';
  const isOfficer = user?.role === 'LOAN_OFFICER';
  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to={isAdmin ? '/admin/pipeline' : '/officer/queue'}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 font-mono tracking-tight">
                {application.applicationNumber}
              </h1>
              <StatusBadge status={application.status} size="lg" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Applicant: {p.fullName} • PAN: {p.panNumber} • Submitted on {new Date(application.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <button
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-xs transition-colors"
        >
          <Download className="w-4 h-4 text-slate-500" />
          Export File (CSV)
        </button>
      </div>

      {actionSuccess && (
        <div className="mb-6 p-4 bg-purple-50 border border-purple-200 text-purple-800 text-xs rounded-xl font-medium flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-purple-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Cols: Details + Eligibility Check + Actions */}
        <div className="lg:col-span-2 space-y-8">
          {/* Key Loan Facility Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-brand-600" />
              Facility Terms
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">Product</span>
                <span className="font-bold text-slate-900 text-sm">{l.loanType}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Requested Amount</span>
                <span className="font-bold text-slate-900 text-sm">
                  ₹{Number(l.amount || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Tenure</span>
                <span className="font-bold text-slate-900 text-sm">{l.tenureMonths} Months</span>
              </div>
              <div>
                <span className="text-slate-500 block">Annual Interest</span>
                <span className="font-bold text-brand-700 text-sm">{l.interestRate}% p.a.</span>
              </div>
            </div>
            <div className="mt-4 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Purpose: </span>
              {l.purpose || 'None stated'}
            </div>
          </div>

          {/* Applicant & Financial Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs text-xs space-y-2">
              <h4 className="font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" />
                Applicant Details
              </h4>
              <div className="flex justify-between">
                <span className="text-slate-400">Name</span>
                <span className="font-semibold text-slate-800">{p.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">DOB</span>
                <span className="font-medium text-slate-800">
                  {p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">PAN</span>
                <span className="font-mono font-semibold text-slate-800">{p.panNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Phone</span>
                <span className="font-medium text-slate-800">{p.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Address</span>
                <span className="font-medium text-slate-800 text-right">
                  {p.address?.street}, {p.address?.city}, {p.address?.state} - {p.address?.pincode}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs text-xs space-y-2">
              <h4 className="font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                Financial Profile
              </h4>
              <div className="flex justify-between">
                <span className="text-slate-400">Employment Type</span>
                <span className="font-semibold text-slate-800">{i.employmentType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Employer / Org</span>
                <span className="font-medium text-slate-800">{i.employerOrBusinessName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Monthly Net Income</span>
                <span className="font-bold text-slate-900">
                  ₹{Number(i.monthlyIncome || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Existing Monthly Debts</span>
                <span className="font-medium text-slate-800">
                  ₹{Number(i.existingMonthlyDebts || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Proposed EMI</span>
                <span className="font-bold text-brand-700">
                  ₹{Math.round(l.estimatedEmi || 0).toLocaleString('en-IN')}/mo
                </span>
              </div>
            </div>
          </div>

          {/* Uploaded Documents */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-600" />
              Uploaded KYC Documents ({application.documents?.length || 0})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {application.documents?.map((doc) => (
                <div
                  key={doc._id}
                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between"
                >
                  <div className="truncate mr-2">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-200 text-slate-700">
                      {doc.documentType}
                    </span>
                    <p className="text-xs font-semibold text-slate-800 truncate mt-1">{doc.originalName}</p>
                    <p className="text-[10px] text-slate-400">{(doc.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button
                    onClick={() => setPreviewDoc(doc)}
                    className="p-2 bg-white border border-slate-200 hover:text-brand-600 text-slate-500 rounded-lg shadow-2xs transition-colors"
                    title="Preview file"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* DETERMINISTIC RULE-BASED ELIGIBILITY CHECK */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand-600" />
                  Deterministic Rule-Based Eligibility Engine
                </h3>
                <p className="text-xs text-slate-500">
                  Evaluates age limits, monthly income thresholds, DTI/FOIR ratio, and KYC completeness.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunEligibility}
                disabled={evaluating}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                {evaluating ? 'Evaluating Rules...' : 'Run Eligibility Check'}
              </button>
            </div>

            {application.eligibilityCheck?.isEvaluated ? (
              <div className="space-y-4">
                {/* Score & Verdict Banner */}
                <div
                  className={`p-4 rounded-xl border flex items-center justify-between ${
                    application.eligibilityCheck.isEligible
                      ? 'bg-purple-50 border-purple-300 text-purple-900'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {application.eligibilityCheck.isEligible ? (
                      <CheckCircle className="w-6 h-6 text-purple-600" />
                    ) : (
                      <XCircle className="w-6 h-6 text-rose-600" />
                    )}
                    <div>
                      <h4 className="text-sm font-bold">
                        Eligibility Result: {application.eligibilityCheck.verdict}
                      </h4>
                      <p className="text-xs opacity-90">
                        Total Weighted Score: {application.eligibilityCheck.score} / {application.eligibilityCheck.maxScore}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2.5 py-1 bg-white/80 rounded-lg">
                    {application.eligibilityCheck.score}%
                  </span>
                </div>

                {/* Detailed Rules Breakdown Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Evaluation Rule</th>
                        <th className="py-2.5 px-4">Result</th>
                        <th className="py-2.5 px-4">Rule Findings & Calculation</th>
                        <th className="py-2.5 px-4 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {application.eligibilityCheck.rulesBreakdown?.map((rule, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-semibold text-slate-800">
                            {rule.ruleName}
                          </td>
                          <td className="py-2.5 px-4">
                            {rule.passed ? (
                              <span className="inline-flex items-center gap-1 text-purple-700 font-bold text-[11px]">
                                <Check className="w-3.5 h-3.5" /> Pass
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-700 font-bold text-[11px]">
                                <X className="w-3.5 h-3.5" /> Fail
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{rule.message}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-slate-700">
                            {rule.passed ? `+${rule.weight}` : '0'} pts
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <p className="text-xs text-slate-500 mb-2">No eligibility evaluation has been run yet for this application.</p>
                <p className="text-[11px] text-slate-400">
                  Click the button above to execute the deterministic rule engine.
                </p>
              </div>
            )}
          </div>

          {/* LOAN OFFICER REVIEW ACTION PANEL */}
          {isOfficer && (
            <div className="bg-white rounded-2xl border-2 border-brand-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-2">
                Credit Officer Recommendation
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Record your first-level underwriting findings, request supplementary information, or recommend sanction.
              </p>

              <form onSubmit={handleSubmitOfficerReview} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Underwriting Action *
                  </label>
                  <select
                    value={officerRec}
                    onChange={(e) => setOfficerRec(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-brand-500 outline-none"
                  >
                    <option value="RECOMMENDED_APPROVAL">Recommend for Approval</option>
                    <option value="RECOMMENDED_REJECTION">Recommend for Rejection</option>
                    <option value="MORE_INFO_NEEDED">Request More Info (Clarification from Applicant)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Officer Remarks & Justification *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={officerNotes}
                    onChange={(e) => setOfficerNotes(e.target.value)}
                    placeholder="Provide detailed underwriting justification or specify missing documentation requested from applicant..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingOfficerReview}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingOfficerReview ? 'Submitting...' : 'Submit Officer Review'}
                </button>
              </form>
            </div>
          )}

          {/* ADMIN FINAL APPROVAL / REJECTION PANEL */}
          {isAdmin && (
            <div className="bg-white rounded-2xl border-2 border-purple-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-2">
                Administrator Final Sanction Decision
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Execute final sanction approval or rejection. Approving will automatically generate the official EMI repayment amortization schedule.
              </p>

              <form onSubmit={handleSubmitAdminDecision} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sanction Decision *
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 px-4 py-2 border rounded-xl cursor-pointer text-xs font-bold bg-white hover:bg-slate-50">
                      <input
                        type="radio"
                        name="adminDec"
                        value="APPROVED"
                        checked={adminDecision === 'APPROVED'}
                        onChange={(e) => setAdminDecision(e.target.value)}
                      />
                      <span className="text-purple-700 font-bold">Approve Loan Application</span>
                    </label>

                    <label className="flex items-center gap-2 px-4 py-2 border rounded-xl cursor-pointer text-xs font-bold bg-white hover:bg-slate-50">
                      <input
                        type="radio"
                        name="adminDec"
                        value="REJECTED"
                        checked={adminDecision === 'REJECTED'}
                        onChange={(e) => setAdminDecision(e.target.value)}
                      />
                      <span className="text-rose-700 font-bold">Reject Application</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sanction Remarks *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={adminRemarks}
                    onChange={(e) => setAdminRemarks(e.target.value)}
                    placeholder="Administrative remarks or conditions for approval/rejection..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingAdminDecision}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-brand-900 text-white rounded-xl text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  {submittingAdminDecision ? 'Recording Decision...' : 'Record Sanction Decision'}
                </button>
              </form>
            </div>
          )}

          {/* APPROVED LOAN REPAYMENT SCHEDULE WITH ADMIN STATUS TOGGLE */}
          {isApproved && repaymentSchedule && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-brand-600" />
                    Repayment Schedule (Amortization Table)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Monthly EMI: ₹{Number(repaymentSchedule.monthlyEmi).toLocaleString('en-IN')} • Total Sanctioned: ₹{Number(repaymentSchedule.loanAmount).toLocaleString('en-IN')}
                    {isAdmin && ' • Click on Status to toggle Paid/Pending'}
                  </p>
                </div>
                <button
                  onClick={handleDownloadCsv}
                  className="px-3 py-1.5 bg-brand-50 text-brand-800 border border-brand-200 rounded-lg text-xs font-semibold hover:bg-brand-100"
                >
                  Download Schedule
                </button>
              </div>

              <div className="overflow-x-auto max-h-96 border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                    <tr className="text-slate-500 uppercase text-[10px] font-semibold">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3">EMI Amount</th>
                      <th className="py-2.5 px-3">Principal</th>
                      <th className="py-2.5 px-3">Interest</th>
                      <th className="py-2.5 px-3">Remaining</th>
                      <th className="py-2.5 px-3">Status</th>
                      {isAdmin && <th className="py-2.5 px-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {repaymentSchedule.installments?.map((inst) => (
                      <tr key={inst._id || inst.installmentNumber} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-bold text-slate-700">#{inst.installmentNumber}</td>
                        <td className="py-2 px-3 text-slate-600">
                          {new Date(inst.dueDate).toLocaleDateString('en-GB')}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900">
                          ₹{inst.emiAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-3 text-slate-700">₹{inst.principal.toLocaleString('en-IN')}</td>
                        <td className="py-2 px-3 text-amber-700">₹{inst.interest.toLocaleString('en-IN')}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          ₹{inst.remainingBalance.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-3">
                          <StatusBadge status={inst.status} size="sm" />
                        </td>
                        {isAdmin && (
                          <td className="py-2 px-3 text-right">
                            <button
                              onClick={() => handleUpdateEmiStatus(inst.installmentNumber, inst.status)}
                              disabled={updatingEmi === inst.installmentNumber}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                                inst.status === 'PAID'
                                  ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
                                  : 'bg-brand-50 text-brand-800 hover:bg-brand-100 border-brand-200'
                              }`}
                            >
                              {inst.status === 'PAID' ? 'Mark Pending' : 'Mark as Paid'}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Col: Audit Log & Timeline */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-600" />
              Complete Audit Timeline
            </h3>
            <TimelineView timeline={application.timeline} />
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
      )}
    </div>
  );
};
