import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  Plus,
  CreditCard,
  Clock,
  CheckCircle,
  AlertCircle,
  FileText,
  ArrowRight,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/client';

export const ApplicantDashboard = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const url = statusFilter ? `/loans/my?status=${statusFilter}` : '/loans/my';
      const res = await api.get(url);
      setApplications(res.data.data.applications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [statusFilter]);

  // Statistics calculation
  const totalApps = applications.length;
  const underReviewCount = applications.filter((a) =>
    ['SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED_APPROVAL', 'RECOMMENDED_REJECTION'].includes(a.status)
  ).length;
  const approvedCount = applications.filter((a) => a.status === 'APPROVED').length;
  const moreInfoCount = applications.filter((a) => a.status === 'MORE_INFO_NEEDED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Applicant Portal</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your active loan applications, respond to requests, and view sanctioned EMI schedules.
          </p>
        </div>
        <Link
          to="/applicant/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Apply for New Loan
        </Link>
      </div>

      {/* Alert banner if more information is required */}
      {moreInfoCount > 0 && (
        <div className="mb-8 bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Action Required: Loan Officer requested additional information
              </p>
              <p className="text-xs text-amber-700">
                You have {moreInfoCount} application(s) awaiting your input or supplementary documents.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter('MORE_INFO_NEEDED')}
            className="text-xs font-bold text-amber-900 hover:underline px-3 py-1 bg-amber-100/80 rounded-lg"
          >
            View Applications
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase">Total Applications</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalApps}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase">Under Review</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-indigo-600">{underReviewCount}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase">Sanctioned / Approved</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-600">{approvedCount}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase">More Info Needed</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-600">{moreInfoCount}</div>
        </div>
      </div>

      {/* Applications List Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-900 text-base">Your Applications</h3>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
              {applications.length}
            </span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="MORE_INFO_NEEDED">More Info Needed</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <button
              onClick={fetchApplications}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              title="Refresh list"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-slate-500 font-medium">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <CreditCard className="w-6 h-6" />
            </div>
            <h4 className="text-base font-semibold text-slate-800">No applications found</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
              You haven't submitted any loan applications matching the selected criteria yet.
            </p>
            <Link
              to="/applicant/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Start New Loan Application
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Application ID</th>
                  <th className="py-3.5 px-4">Loan Type</th>
                  <th className="py-3.5 px-4">Principal Amount</th>
                  <th className="py-3.5 px-4">Tenure & Est. EMI</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Last Updated</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-900 font-mono text-xs">
                      {app.applicationNumber}
                    </td>
                    <td className="py-4 px-4 font-medium text-slate-700">
                      {app.loanDetails?.loanType} Loan
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-900">
                      ₹{Number(app.loanDetails?.amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-600">
                      <div>{app.loanDetails?.tenureMonths} Months</div>
                      <div className="text-[11px] text-slate-400">
                        ₹{Math.round(app.loanDetails?.estimatedEmi || 0).toLocaleString('en-IN')}/mo
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-500">
                      {new Date(app.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {app.status === 'DRAFT' ? (
                        <Link
                          to={`/applicant/new?draftId=${app._id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Resume Draft
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <Link
                          to={`/applicant/applications/${app._id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                        >
                          View Details
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
