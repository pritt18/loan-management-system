import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { EmiCalculatorCard } from '../../components/common/EmiCalculatorCard';
import { DocumentPreviewModal } from '../../components/common/DocumentPreviewModal';
import {
  User,
  CreditCard,
  Briefcase,
  FileUp,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Save,
  Trash2,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import api from '../../api/client';

const FIXED_INTEREST_RATES = {
  PERSONAL: 12.5,
  HOME: 8.5,
  VEHICLE: 9.5,
  BUSINESS: 14.0,
};

export const NewApplication = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draftId');

  const [currentStep, setCurrentStep] = useState(1);
  const [applicationId, setApplicationId] = useState(draftIdParam || null);
  const [applicationNumber, setApplicationNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  // Form State
  const [personalDetails, setPersonalDetails] = useState({
    fullName: user?.name || '',
    dateOfBirth: '',
    panNumber: '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [loanDetails, setLoanDetails] = useState({
    loanType: 'PERSONAL',
    amount: 250000,
    tenureMonths: 24,
    purpose: '',
  });

  const [incomeDetails, setIncomeDetails] = useState({
    monthlyIncome: 65000,
    employmentType: 'SALARIED',
    employerOrBusinessName: '',
    existingMonthlyDebts: 0,
  });

  const [documents, setDocuments] = useState([]);
  const [uploadingDocType, setUploadingDocType] = useState(null);

  // Load existing draft if present
  useEffect(() => {
    if (draftIdParam) {
      loadDraft(draftIdParam);
    }
  }, [draftIdParam]);

  const loadDraft = async (id) => {
    setLoading(true);
    try {
      const res = await api.get(`/loans/${id}`);
      const app = res.data.data.application;
      setApplicationId(app._id);
      setApplicationNumber(app.applicationNumber);
      setCurrentStep(app.currentStep || 1);

      if (app.personalDetails) {
        setPersonalDetails({
          fullName: app.personalDetails.fullName || user?.name || '',
          dateOfBirth: app.personalDetails.dateOfBirth
            ? new Date(app.personalDetails.dateOfBirth).toISOString().split('T')[0]
            : '',
          panNumber: app.personalDetails.panNumber || '',
          phone: app.personalDetails.phone || user?.phone || '',
          street: app.personalDetails.address?.street || '',
          city: app.personalDetails.address?.city || '',
          state: app.personalDetails.address?.state || '',
          pincode: app.personalDetails.address?.pincode || '',
        });
      }

      if (app.loanDetails) {
        setLoanDetails({
          loanType: app.loanDetails.loanType || 'PERSONAL',
          amount: app.loanDetails.amount || 250000,
          tenureMonths: app.loanDetails.tenureMonths || 24,
          purpose: app.loanDetails.purpose || '',
        });
      }

      if (app.incomeDetails) {
        setIncomeDetails({
          monthlyIncome: app.incomeDetails.monthlyIncome || 65000,
          employmentType: app.incomeDetails.employmentType || 'SALARIED',
          employerOrBusinessName: app.incomeDetails.employerOrBusinessName || '',
          existingMonthlyDebts: app.incomeDetails.existingMonthlyDebts || 0,
        });
      }

      setDocuments(app.documents || []);
    } catch (err) {
      setError('Failed to load draft application');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async (targetStep = currentStep, silent = false) => {
    if (!silent) setSaveLoading(true);
    setError('');
    try {
      const payload = {
        currentStep: targetStep,
        personalDetails: {
          fullName: personalDetails.fullName,
          dateOfBirth: personalDetails.dateOfBirth || null,
          panNumber: personalDetails.panNumber.toUpperCase(),
          phone: personalDetails.phone,
          address: {
            street: personalDetails.street,
            city: personalDetails.city,
            state: personalDetails.state,
            pincode: personalDetails.pincode,
          },
        },
        loanDetails: {
          loanType: loanDetails.loanType,
          amount: Number(loanDetails.amount),
          tenureMonths: Number(loanDetails.tenureMonths),
          purpose: loanDetails.purpose,
        },
        incomeDetails: {
          monthlyIncome: Number(incomeDetails.monthlyIncome),
          employmentType: incomeDetails.employmentType,
          employerOrBusinessName: incomeDetails.employerOrBusinessName,
          existingMonthlyDebts: Number(incomeDetails.existingMonthlyDebts),
        },
      };

      let res;
      if (applicationId) {
        res = await api.put(`/loans/draft/${applicationId}`, payload);
      } else {
        res = await api.post('/loans/draft', payload);
      }

      const savedApp = res.data.data.application;
      setApplicationId(savedApp._id);
      setApplicationNumber(savedApp.applicationNumber);

      if (!silent) {
        setSuccessMsg('Draft progress saved successfully!');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
      return savedApp;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save draft');
      throw err;
    } finally {
      if (!silent) setSaveLoading(false);
    }
  };

  const validateStep = (step) => {
    setError('');
    if (step === 1) {
      if (!personalDetails.fullName.trim()) {
        setError('Full name is required');
        return false;
      }
      if (!personalDetails.dateOfBirth) {
        setError('Date of birth is required');
        return false;
      }
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(personalDetails.panNumber.trim().toUpperCase())) {
        setError('Please enter a valid 10-character PAN Number (e.g. ABCDE1234F)');
        return false;
      }
      if (!personalDetails.phone || personalDetails.phone.length < 10) {
        setError('Please enter a valid 10-digit phone number');
        return false;
      }
      if (!personalDetails.city.trim() || !personalDetails.pincode.trim()) {
        setError('City and postal code are required');
        return false;
      }
    }

    if (step === 2) {
      if (Number(loanDetails.amount) < 10000) {
        setError('Minimum loan amount is ₹10,000');
        return false;
      }
      if (Number(loanDetails.tenureMonths) < 3) {
        setError('Minimum tenure is 3 months');
        return false;
      }
      if (!loanDetails.purpose.trim()) {
        setError('Please specify the loan purpose');
        return false;
      }
    }

    if (step === 3) {
      if (Number(incomeDetails.monthlyIncome) < 1000) {
        setError('Please specify valid monthly income');
        return false;
      }
      if (!incomeDetails.employerOrBusinessName.trim()) {
        setError('Employer or business name is required');
        return false;
      }
    }

    if (step === 4) {
      const hasIdProof = documents.some((d) => d.documentType === 'ID_PROOF');
      const hasIncomeProof = documents.some((d) => d.documentType === 'INCOME_PROOF');
      if (!hasIdProof || !hasIncomeProof) {
        setError('Please upload both mandatory documents: ID Proof and Income Proof');
        return false;
      }
    }

    return true;
  };

  const handleNextStep = async () => {
    if (!validateStep(currentStep)) return;
    try {
      const nextStep = currentStep + 1;
      await handleSaveDraft(nextStep, true);
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      // Handled in handleSaveDraft
    }
  };

  const handlePrevStep = () => {
    setError('');
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileUpload = async (e, documentType) => {
    const file = e.target.files[0];
    if (!file) return;

    setError('');
    setUploadingDocType(documentType);

    try {
      // Ensure draft exists first
      let currentAppId = applicationId;
      if (!currentAppId) {
        const saved = await handleSaveDraft(currentStep, true);
        currentAppId = saved._id;
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', documentType);

      const res = await api.post(`/loans/${currentAppId}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setDocuments((prev) => [...prev, res.data.data.document]);
      setSuccessMsg(`${documentType.replace('_', ' ')} uploaded successfully`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'File upload failed');
    } finally {
      setUploadingDocType(null);
      e.target.value = '';
    }
  };

  const handleDeleteDocument = async (docId) => {
    try {
      await api.delete(`/loans/${applicationId}/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove document');
    }
  };

  const handleSubmitApplication = async () => {
    if (!validateStep(4)) return;
    setLoading(true);
    setError('');

    try {
      await handleSaveDraft(5, true);
      const res = await api.post(`/loans/submit/${applicationId}`);
      navigate(`/applicant/applications/${applicationId}?submitted=true`);
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please check form completeness.');
      setLoading(false);
    }
  };

  const steps = [
    { number: 1, title: 'Personal Details', icon: User },
    { number: 2, title: 'Loan Details', icon: CreditCard },
    { number: 3, title: 'Income & Employment', icon: Briefcase },
    { number: 4, title: 'Document Upload', icon: FileUp },
    { number: 5, title: 'Review & Submit', icon: CheckCircle2 },
  ];

  if (loading && draftIdParam) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500 font-medium">Loading draft application...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title & Draft Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Loan Application Wizard</h1>
          <p className="text-sm text-slate-500">
            {applicationNumber ? `Draft Ref: ${applicationNumber}` : 'Complete the steps below to apply for your loan'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleSaveDraft(currentStep, false)}
          disabled={saveLoading}
          className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-xs transition-colors"
        >
          <Save className="w-3.5 h-3.5 text-slate-500" />
          {saveLoading ? 'Saving...' : 'Save as Draft'}
        </button>
      </div>

      {/* Stepped Progress Bar */}
      <div className="mb-8 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 w-full z-0"></div>
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-brand-600 transition-all duration-300 z-0"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          ></div>

          {steps.map((s) => {
            const Icon = s.icon;
            const isCompleted = currentStep > s.number;
            const isCurrent = currentStep === s.number;

            return (
              <div key={s.number} className="relative z-10 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (s.number < currentStep) setCurrentStep(s.number);
                  }}
                  disabled={s.number > currentStep}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                    isCompleted
                      ? 'bg-brand-600 text-white shadow-xs'
                      : isCurrent
                      ? 'bg-white border-2 border-brand-600 text-brand-600 shadow-md ring-4 ring-brand-100'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                </button>
                <span
                  className={`text-[11px] font-medium mt-1.5 hidden sm:block ${
                    isCurrent ? 'text-brand-700 font-bold' : isCompleted ? 'text-slate-700' : 'text-slate-400'
                  }`}
                >
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Notifications / Alerts */}
      {error && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-6 p-4 bg-purple-50 border border-purple-200 text-purple-800 text-xs rounded-xl font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-purple-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Step Contents */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-8">
        {/* STEP 1: PERSONAL DETAILS */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 1: Personal Details</h2>
              <p className="text-xs text-slate-500">Provide legal identification and primary contact details</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name *</label>
                <input
                  type="text"
                  value={personalDetails.fullName}
                  onChange={(e) => setPersonalDetails({ ...personalDetails, fullName: e.target.value })}
                  placeholder="As per PAN Card"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                <input
                  type="date"
                  value={personalDetails.dateOfBirth}
                  onChange={(e) => setPersonalDetails({ ...personalDetails, dateOfBirth: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                />
                <span className="text-[10px] text-slate-400">Must be at least 21 years old</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PAN Card Number *</label>
                <input
                  type="text"
                  maxLength={10}
                  value={personalDetails.panNumber}
                  onChange={(e) => setPersonalDetails({ ...personalDetails, panNumber: e.target.value.toUpperCase() })}
                  placeholder="e.g. ABCDE1234F"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 uppercase font-mono focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Mobile Number *</label>
                <input
                  type="tel"
                  value={personalDetails.phone}
                  onChange={(e) => setPersonalDetails({ ...personalDetails, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Street Address *</label>
                <input
                  type="text"
                  value={personalDetails.street}
                  onChange={(e) => setPersonalDetails({ ...personalDetails, street: e.target.value })}
                  placeholder="House/Flat number, Building, Street"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  value={personalDetails.city}
                  onChange={(e) => setPersonalDetails({ ...personalDetails, city: e.target.value })}
                  placeholder="e.g. Mumbai, Bengaluru"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State & Postal Code *</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={personalDetails.state}
                    onChange={(e) => setPersonalDetails({ ...personalDetails, state: e.target.value })}
                    placeholder="State"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={personalDetails.pincode}
                    onChange={(e) => setPersonalDetails({ ...personalDetails, pincode: e.target.value })}
                    placeholder="Pincode"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: LOAN DETAILS & EMI PREVIEW */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 2: Loan Requirements & Live EMI Preview</h2>
              <p className="text-xs text-slate-500">Configure loan product, required capital, and preferred repayment tenure</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Loan Category *</label>
                  <select
                    value={loanDetails.loanType}
                    onChange={(e) => setLoanDetails({ ...loanDetails, loanType: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:ring-2 focus:ring-brand-500 outline-none font-medium"
                  >
                    <option value="PERSONAL">Personal Loan (12.5% p.a.)</option>
                    <option value="HOME">Home Loan (8.5% p.a.)</option>
                    <option value="VEHICLE">Vehicle Loan (9.5% p.a.)</option>
                    <option value="BUSINESS">Business Loan (14.0% p.a.)</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700">Requested Amount (INR) *</label>
                    <span className="text-sm font-bold text-brand-700">
                      ₹{Number(loanDetails.amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="25000"
                    max="5000000"
                    step="25000"
                    value={loanDetails.amount}
                    onChange={(e) => setLoanDetails({ ...loanDetails, amount: Number(e.target.value) })}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>₹25,000</span>
                    <span>₹50,00,000</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700">Repayment Tenure (Months) *</label>
                    <span className="text-sm font-bold text-brand-700">{loanDetails.tenureMonths} Months ({Math.round((loanDetails.tenureMonths / 12) * 10) / 10} yrs)</span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="84"
                    step="6"
                    value={loanDetails.tenureMonths}
                    onChange={(e) => setLoanDetails({ ...loanDetails, tenureMonths: Number(e.target.value) })}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>6 Months</span>
                    <span>84 Months (7 Yrs)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Specific Purpose of Loan *</label>
                  <textarea
                    rows={3}
                    value={loanDetails.purpose}
                    onChange={(e) => setLoanDetails({ ...loanDetails, purpose: e.target.value })}
                    placeholder="e.g. Home interior upgrade, purchase of equipment, working capital..."
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>

              {/* Real-time EMI Card Preview */}
              <div>
                <EmiCalculatorCard
                  amount={loanDetails.amount}
                  interestRate={FIXED_INTEREST_RATES[loanDetails.loanType]}
                  tenureMonths={loanDetails.tenureMonths}
                  loanType={loanDetails.loanType}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: INCOME DETAILS */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 3: Income & Employment Details</h2>
              <p className="text-xs text-slate-500">Used for debt-to-income (DTI) and eligibility risk checks</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type *</label>
                <select
                  value={incomeDetails.employmentType}
                  onChange={(e) => setIncomeDetails({ ...incomeDetails, employmentType: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white focus:ring-2 focus:ring-brand-500 outline-none"
                >
                  <option value="SALARIED">Salaried Employee</option>
                  <option value="SELF_EMPLOYED">Self-Employed Professional</option>
                  <option value="BUSINESS">Business Owner</option>
                  <option value="OTHER">Other / Consultant</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employer or Registered Business Name *
                </label>
                <input
                  type="text"
                  value={incomeDetails.employerOrBusinessName}
                  onChange={(e) => setIncomeDetails({ ...incomeDetails, employerOrBusinessName: e.target.value })}
                  placeholder="e.g. Tata Consultancy Services, Private Ltd"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Net Monthly Income (INR) *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-semibold">₹</span>
                  <input
                    type="number"
                    min="1000"
                    value={incomeDetails.monthlyIncome}
                    onChange={(e) => setIncomeDetails({ ...incomeDetails, monthlyIncome: Number(e.target.value) })}
                    className="w-full pl-8 pr-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <span className="text-[10px] text-slate-400">Take-home salary or net business surplus</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Existing Monthly EMIs / Debt Obligations (INR)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-semibold">₹</span>
                  <input
                    type="number"
                    min="0"
                    value={incomeDetails.existingMonthlyDebts}
                    onChange={(e) => setIncomeDetails({ ...incomeDetails, existingMonthlyDebts: Number(e.target.value) })}
                    className="w-full pl-8 pr-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-800 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <span className="text-[10px] text-slate-400">Total monthly repayments on existing active loans</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: DOCUMENT UPLOAD */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 4: Document Verification Uploads</h2>
              <p className="text-xs text-slate-500">
                Please upload clear copies of required KYC and financial proofs (PDF, JPG, PNG up to 5MB)
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* ID Proof Box */}
              <div className="border border-dashed border-slate-300 rounded-2xl p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-slate-800">1. Identity Proof *</h4>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                    Mandatory
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  PAN Card, Aadhaar Card, Passport, or Voter ID
                </p>

                <label className="cursor-pointer inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition-colors shadow-xs">
                  <FileUp className="w-4 h-4 text-brand-600" />
                  {uploadingDocType === 'ID_PROOF' ? 'Uploading...' : 'Upload ID Proof'}
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileUpload(e, 'ID_PROOF')}
                    disabled={uploadingDocType !== null}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Income Proof Box */}
              <div className="border border-dashed border-slate-300 rounded-2xl p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-slate-800">2. Income Proof *</h4>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                    Mandatory
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  Last 3 Months Salary Slips, ITR Acknowledgement, or Bank Statement
                </p>

                <label className="cursor-pointer inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-400 transition-colors shadow-xs">
                  <FileUp className="w-4 h-4 text-brand-600" />
                  {uploadingDocType === 'INCOME_PROOF' ? 'Uploading...' : 'Upload Income Proof'}
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileUpload(e, 'INCOME_PROOF')}
                    disabled={uploadingDocType !== null}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Uploaded Documents List */}
            <div className="mt-6">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Uploaded Attachments ({documents.length})
              </h4>
              {documents.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No files attached yet. Please upload both documents above.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {documents.map((doc) => (
                    <div key={doc._id} className="p-3.5 flex items-center justify-between hover:bg-slate-50">
                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                          {doc.documentType}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{doc.originalName}</p>
                          <p className="text-[10px] text-slate-400">{(doc.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Preview Document"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete File"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 5: REVIEW & SUBMIT */}
        {currentStep === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 5: Review & Confirm Submission</h2>
              <p className="text-xs text-slate-500">
                Please verify your application details before final submission for credit officer review
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Personal Summary */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Applicant Profile
                </h4>
                <div className="space-y-1 text-xs text-slate-700">
                  <p><span className="font-semibold text-slate-900">Name:</span> {personalDetails.fullName}</p>
                  <p><span className="font-semibold text-slate-900">PAN:</span> {personalDetails.panNumber}</p>
                  <p><span className="font-semibold text-slate-900">DOB:</span> {personalDetails.dateOfBirth}</p>
                  <p><span className="font-semibold text-slate-900">Phone:</span> {personalDetails.phone}</p>
                  <p><span className="font-semibold text-slate-900">City:</span> {personalDetails.city}, {personalDetails.state}</p>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Financials & Employment
                </h4>
                <div className="space-y-1 text-xs text-slate-700">
                  <p><span className="font-semibold text-slate-900">Monthly Income:</span> ₹{Number(incomeDetails.monthlyIncome).toLocaleString('en-IN')}</p>
                  <p><span className="font-semibold text-slate-900">Employment:</span> {incomeDetails.employmentType}</p>
                  <p><span className="font-semibold text-slate-900">Organization:</span> {incomeDetails.employerOrBusinessName}</p>
                  <p><span className="font-semibold text-slate-900">Existing Debts:</span> ₹{Number(incomeDetails.existingMonthlyDebts).toLocaleString('en-IN')}/mo</p>
                </div>
              </div>
            </div>

            {/* Loan Terms Card */}
            <div className="border border-slate-200 rounded-xl p-5 bg-gradient-to-r from-brand-50 to-indigo-50/50">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-700">
                    {loanDetails.loanType} LOAN FACILITY
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    ₹{Number(loanDetails.amount).toLocaleString('en-IN')}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Tenure: {loanDetails.tenureMonths} Months • Interest: {FIXED_INTEREST_RATES[loanDetails.loanType]}% p.a.
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs text-slate-500">Estimated Monthly EMI</span>
                  <div className="text-xl font-extrabold text-brand-700">
                    ₹{Math.round(
                      (Number(loanDetails.amount) *
                        (FIXED_INTEREST_RATES[loanDetails.loanType] / 1200) *
                        Math.pow(1 + FIXED_INTEREST_RATES[loanDetails.loanType] / 1200, loanDetails.tenureMonths)) /
                        (Math.pow(1 + FIXED_INTEREST_RATES[loanDetails.loanType] / 1200, loanDetails.tenureMonths) - 1)
                    ).toLocaleString('en-IN')}
                    <span className="text-xs font-normal text-slate-500">/mo</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <strong>Declaration:</strong> I hereby certify that the information provided is accurate and verifiable. I understand that submitting this application triggers deterministic credit eligibility checks and officer review.
            </div>
          </div>
        )}

        {/* Wizard Controls */}
        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrevStep}
              className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous Step
            </button>
          ) : (
            <div></div>
          )}

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
            >
              Next Step
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitApplication}
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-bold shadow-md transition-colors disabled:opacity-50"
            >
              {loading ? 'Submitting Application...' : 'Confirm & Submit Application'}
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
      )}
    </div>
  );
};
