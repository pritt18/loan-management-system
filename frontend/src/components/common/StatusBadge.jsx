import React from 'react';
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  Hourglass,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';

export const StatusBadge = ({ status, size = 'sm' }) => {
  const configs = {
    DRAFT: {
      label: 'Draft',
      bg: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: FileText,
    },
    SUBMITTED: {
      label: 'Submitted',
      bg: 'bg-brand-50 text-brand-700 border-brand-200',
      icon: Clock,
    },
    UNDER_REVIEW: {
      label: 'Under Review',
      bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: Hourglass,
    },
    MORE_INFO_NEEDED: {
      label: 'More Info Needed',
      bg: 'bg-amber-50 text-amber-800 border-amber-300',
      icon: AlertTriangle,
    },
    RECOMMENDED_APPROVAL: {
      label: 'Recommended for Approval',
      bg: 'bg-purple-50 text-purple-800 border-purple-300',
      icon: ArrowUpRight,
    },
    RECOMMENDED_REJECTION: {
      label: 'Recommended for Rejection',
      bg: 'bg-rose-50 text-rose-800 border-rose-300',
      icon: ShieldAlert,
    },
    APPROVED: {
      label: 'Approved',
      bg: 'bg-purple-100 text-purple-900 border-purple-300 font-semibold',
      icon: CheckCircle,
    },
    REJECTED: {
      label: 'Rejected',
      bg: 'bg-red-100 text-red-900 border-red-300 font-semibold',
      icon: XCircle,
    },
    // EMI statuses
    PENDING: {
      label: 'Pending',
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: Clock,
    },
    PAID: {
      label: 'Paid',
      bg: 'bg-purple-50 text-purple-800 border-purple-300',
      icon: CheckCircle,
    },
    OVERDUE: {
      label: 'Overdue',
      bg: 'bg-rose-100 text-rose-900 border-rose-300 font-semibold',
      icon: AlertTriangle,
    },
  };

  const config = configs[status] || {
    label: status,
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock,
  };

  const Icon = config.icon;
  const sizeClasses = size === 'lg' ? 'px-3 py-1.5 text-sm gap-2' : 'px-2.5 py-0.5 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full border ${config.bg} ${sizeClasses} transition-colors`}
    >
      <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span>{config.label}</span>
    </span>
  );
};
