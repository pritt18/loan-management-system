import React from 'react';
import { StatusBadge } from './StatusBadge';
import { UserCheck, Clock, FileCheck, ArrowRight, Info } from 'lucide-react';

export const TimelineView = ({ timeline = [] }) => {
  if (!timeline || timeline.length === 0) {
    return <p className="text-sm text-slate-400 italic">No timeline events recorded yet.</p>;
  }

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {timeline.map((item, idx) => {
        const isLatest = idx === timeline.length - 1;
        return (
          <div key={item._id || idx} className="relative group">
            {/* Timeline node dot */}
            <div
              className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 bg-white flex items-center justify-center transition-transform group-hover:scale-110 ${
                isLatest ? 'border-brand-600 ring-4 ring-brand-100' : 'border-slate-300'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isLatest ? 'bg-brand-600 animate-pulse' : 'bg-slate-400'
                }`}
              />
            </div>

            {/* Event Content */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 transition-all hover:border-slate-300 hover:shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs font-semibold text-slate-700">
                    by {item.changedByName || 'System'}
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                    {item.role || 'USER'}
                  </span>
                </div>
                <div className="flex items-center text-xs text-slate-400 gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                </div>
              </div>

              {item.remarks && (
                <div className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100 flex items-start gap-2">
                  <Info className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{item.remarks}</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
