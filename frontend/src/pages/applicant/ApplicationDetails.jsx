import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import { TimelineView } from '../../components/common/TimelineView';
import { DocumentPreviewModal } from '../../components/common/DocumentPreviewModal';
import {
  CreditCard,
  Calendar,
  FileText,
  User,
  Briefcase,
  AlertTriangle,
  Send,
  Eye,
  Download,
  ArrowLeft,
  CheckCircle,
  Clock,
} from 'lucide-react';
import api from '../../api/client';

export const ApplicationDetails = () => {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [repaymentSchedule, setRepaymentSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  // More Info Response form state
  const [responseText, setResponseText] = useState('');
  const [submittingResponse, setSubmittingResponse] = useState(false);
  const [responseSuccess, setResponseSuccess] = useState('');

  const fetchApplicationDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/loans/${id}`);
      setApplication(res.data.data.application);
      setRepaymentSchedule(res.data.data.repaymentSchedule);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch application details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplicationDetails();
  }, [id]);

  const handleRespondMoreInfo = async (e) => {
    e.preventDefault();
    if (!responseText.trim()) return;

    setSubmittingResponse(true);
    setError('');
    try {
      await api.post(`/loans/${id}/respond-more-info`, { response: responseText });
      setResponseSuccess('Your reply has been submitted. The application is now returned to the review queue.');
      setResponseText('');
      fetchApplicationDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit response');
    } finally {
      setSubmittingResponse(false);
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
          <p className="text-sm text-slate-500 font-medium">Loading application file...</p>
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
          to="/applicant/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const p = application?.personalDetails || {};
  const l = application?.loanDetails || {};
  const i = application?.incomeDetails || {};
  const isApproved = application?.status === 'APPROVED';
  const isMoreInfoNeeded = application?.status === 'MORE_INFO_NEEDED';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to="/applicant/dashboard"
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
              Submitted on {new Date(application.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <button
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-xs transition-colors"
        >
          <Download className="w-4 h-4 text-slate-500" />
          Export Application (CSV)
        </button>
      </div>

      {/* MORE INFO NEEDED ACTION BANNER */}
      {isMoreInfoNeeded && (
        <div className="mb-8 bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start gap-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-amber-900">
                Loan Officer Requires Supplementary Information
              </h3>
              <p className="text-xs text-amber-800 mt-1">
                The credit evaluation team reviewed your application and noted:
              </p>
              <div className="mt-2.5 p-3.5 bg-white rounded-xl border border-amber-200 text-xs font-medium text-slate-800">
                "{application.officerReview?.notes || 'Please provide updated financial documents'}"
              </div>
            </div>
          </div>

          {responseSuccess ? (
            <div className="p-3.5 bg-purple-100 text-purple-800 text-xs font-semibold rounded-xl">
              {responseSuccess}
            </div>
          ) : (
            <form onSubmit={handleRespondMoreInfo} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Your Clarification / Response:</label>
              <textarea
                required
                rows={3}
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Write your explanation or details here..."
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
              />
              <button
                type="submit"
                disabled={submittingResponse}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingResponse ? 'Submitting...' : 'Submit Clarification'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Main Grid: Details + Repayment Schedule + Audit Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Columns: Application Data & Repayment Schedule */}
        <div className="lg:col-span-2 space-y-8">
          {/* Key Loan Facility Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-brand-600" />
              Loan Sanction Overview
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <span className="text-[11px] text-slate-500 block">Loan Product</span>
                <span className="text-sm font-bold text-slate-900">{l.loanType}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Principal Amount</span>
                <span className="text-sm font-bold text-slate-900">
                  ₹{Number(l.amount || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Tenure</span>
                <span className="text-sm font-bold text-slate-900">{l.tenureMonths} Months</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Interest Rate</span>
                <span className="text-sm font-bold text-brand-600">{l.interestRate}% p.a.</span>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Stated Purpose: </span>
              {l.purpose || 'Not specified'}
            </div>
          </div>

          {/* Profile & Employment Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" />
                Personal Details
              </h4>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Full Name</span>
                  <span className="font-medium text-slate-800">{p.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">PAN</span>
                  <span className="font-mono font-medium text-slate-800">{p.panNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Date of Birth</span>
                  <span className="font-medium text-slate-800">
                    {p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString() : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Phone</span>
                  <span className="font-medium text-slate-800">{p.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">City / State</span>
                  <span className="font-medium text-slate-800">{p.address?.city}, {p.address?.state}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                Income & Employment
              </h4>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Employment Type</span>
                  <span className="font-medium text-slate-800">{i.employmentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Employer / Org</span>
                  <span className="font-medium text-slate-800">{i.employerOrBusinessName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Monthly Net Income</span>
                  <span className="font-medium text-slate-800">₹{Number(i.monthlyIncome || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Existing Debts</span>
                  <span className="font-medium text-slate-800">₹{Number(i.existingMonthlyDebts || 0).toLocaleString('en-IN')}/mo</span>
                </div>
              </div>
            </div>
          </div>

          {/* Uploaded Documents */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-600" />
              Attached KYC Documents ({application.documents?.length || 0})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {application.documents?.map((doc) => (
                <div
                  key={doc._id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between hover:bg-slate-100 transition-colors"
                >
                  <div className="truncate mr-2">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-200 text-slate-700">
                      {doc.documentType}
                    </span>
                    <p className="text-xs font-semibold text-slate-800 truncate mt-1">{doc.originalName}</p>
                  </div>
                  <button
                    onClick={() => setPreviewDoc(doc)}
                    className="p-1.5 bg-white border border-slate-200 hover:text-brand-600 text-slate-500 rounded-lg shadow-2xs"
                    title="Preview file"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* APPROVED LOAN REPAYMENT SCHEDULE (EMI TABLE) */}
          {isApproved && repaymentSchedule && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-brand-600" />
                    Sanctioned Repayment Schedule (Amortization)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Monthly EMI: ₹{Number(repaymentSchedule.monthlyEmi).toLocaleString('en-IN')} • Total Payable: ₹{Number(repaymentSchedule.totalPayable).toLocaleString('en-IN')}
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
                      <th className="py-2.5 px-3">Balance</th>
                      <th className="py-2.5 px-3">Status</th>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Column: Complete Audit Timeline */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-600" />
              Application Audit Trail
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
