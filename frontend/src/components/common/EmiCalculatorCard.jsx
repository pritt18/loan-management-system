import React from 'react';
import { Calculator, Percent, Calendar, IndianRupee } from 'lucide-react';

export const calculateEmiValues = (p, annualRate, n) => {
  const principal = Number(p) || 0;
  const rate = Number(annualRate) / 12 / 100;
  const tenure = Number(n) || 1;

  if (principal <= 0 || tenure <= 0) {
    return { monthlyEmi: 0, totalInterest: 0, totalPayable: 0, principalPercent: 100, interestPercent: 0 };
  }

  if (rate === 0) {
    const emi = Math.round(principal / tenure);
    return { monthlyEmi: emi, totalInterest: 0, totalPayable: principal, principalPercent: 100, interestPercent: 0 };
  }

  const factor = Math.pow(1 + rate, tenure);
  const emi = (principal * rate * factor) / (factor - 1);
  const monthlyEmi = Math.round(emi);
  const totalPayable = Math.round(monthlyEmi * tenure);
  const totalInterest = Math.max(0, totalPayable - principal);

  const principalPercent = Math.round((principal / totalPayable) * 100);
  const interestPercent = 100 - principalPercent;

  return { monthlyEmi, totalInterest, totalPayable, principalPercent, interestPercent };
};

export const EmiCalculatorCard = ({
  amount = 200000,
  interestRate = 12.5,
  tenureMonths = 24,
  loanType = 'PERSONAL',
}) => {
  const { monthlyEmi, totalInterest, totalPayable, principalPercent, interestPercent } = calculateEmiValues(
    amount,
    interestRate,
    tenureMonths
  );

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-xl border border-slate-700">
      <div className="flex items-center justify-between pb-4 border-b border-slate-700/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-brand-500/20 text-brand-400 rounded-lg">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-sm text-slate-100">EMI & Amortization Preview</h4>
            <p className="text-xs text-slate-400">Fixed rate: {interestRate}% p.a. ({loanType} Loan)</p>
          </div>
        </div>
        <span className="text-xs uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
          Auto-Calculated
        </span>
      </div>

      <div className="my-5 text-center bg-slate-800/80 rounded-xl p-4 border border-slate-700/50">
        <span className="text-xs uppercase tracking-wider text-slate-400 font-medium">Monthly Installment</span>
        <div className="text-3xl font-extrabold text-white mt-1 tracking-tight flex items-center justify-center">
          <span>₹{monthlyEmi.toLocaleString('en-IN')}</span>
          <span className="text-xs text-slate-400 font-normal ml-1">/month</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center mb-5">
        <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/40">
          <span className="text-[11px] text-slate-400 block">Principal</span>
          <span className="text-sm font-semibold text-slate-100">
            ₹{Number(amount).toLocaleString('en-IN')}
          </span>
        </div>
        <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/40">
          <span className="text-[11px] text-slate-400 block">Total Interest</span>
          <span className="text-sm font-semibold text-amber-400">
            ₹{totalInterest.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/40">
          <span className="text-[11px] text-slate-400 block">Total Amount</span>
          <span className="text-sm font-semibold text-emerald-400">
            ₹{totalPayable.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Visual Amortization Proportion Bar */}
      <div>
        <div className="flex justify-between text-xs text-slate-400 mb-1.5">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-500 inline-block"></span>
            Principal ({principalPercent}%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
            Interest ({interestPercent}%)
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden flex">
          <div style={{ width: `${principalPercent}%` }} className="bg-brand-500 transition-all duration-300"></div>
          <div style={{ width: `${interestPercent}%` }} className="bg-amber-400 transition-all duration-300"></div>
        </div>
      </div>
    </div>
  );
};
