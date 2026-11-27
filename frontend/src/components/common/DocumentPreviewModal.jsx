import React from 'react';
import { X, ExternalLink, Download, FileText } from 'lucide-react';

export const DocumentPreviewModal = ({ document, onClose }) => {
  if (!document) return null;

  const isPdf = document.mimeType === 'application/pdf' || document.originalName.toLowerCase().endsWith('.pdf');
  const apiBase = import.meta.env.VITE_API_BASE_URL || '';
  const fileUrl = document.path.startsWith('http') ? document.path : `${apiBase}${document.path}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-50 text-brand-600 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-800">{document.originalName}</h3>
              <p className="text-xs text-slate-500">
                Type: {document.documentType} • Size: {(document.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Open in new window"
            >
              <ExternalLink className="w-5 h-5" />
            </a>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[400px]">
          {isPdf ? (
            <iframe
              src={`${fileUrl}#view=FitH`}
              title={document.originalName}
              className="w-full h-[65vh] rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={fileUrl}
              alt={document.originalName}
              className="max-h-[65vh] max-w-full object-contain rounded-lg shadow-sm"
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex justify-between items-center text-xs text-slate-500">
          <span>Uploaded on {new Date(document.uploadedAt).toLocaleString()}</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-colors"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
