import { ANNUAL_INTEREST_RATES } from '../config/constants.js';

/**
 * Calculates standard Equated Monthly Installment (EMI).
 * Formula: E = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * @param {number} principal - Loan principal amount
 * @param {number} annualRate - Annual interest rate in percentage (e.g. 10.5 for 10.5%)
 * @param {number} tenureMonths - Loan tenure in months
 */
export const calculateEmi = (principal, annualRate, tenureMonths) => {
  const p = Number(principal);
  const r = Number(annualRate) / 12 / 100;
  const n = Number(tenureMonths);

  if (p <= 0 || n <= 0) {
    return {
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayable: 0,
      principal: p,
      annualRate,
      tenureMonths: n,
    };
  }

  if (r === 0) {
    const monthlyEmi = Math.round(p / n);
    return {
      monthlyEmi,
      totalInterest: 0,
      totalPayable: p,
      principal: p,
      annualRate: 0,
      tenureMonths: n,
    };
  }

  const factor = Math.pow(1 + r, n);
  const emi = (p * r * factor) / (factor - 1);
  const monthlyEmi = Math.round(emi * 100) / 100;
  const totalPayable = Math.round(monthlyEmi * n * 100) / 100;
  const totalInterest = Math.round((totalPayable - p) * 100) / 100;

  return {
    monthlyEmi,
    totalInterest,
    totalPayable,
    principal: p,
    annualRate,
    tenureMonths: n,
  };
};

/**
 * Generates month-by-month repayment schedule (Amortization table).
 */
export const generateRepaymentSchedule = (principal, annualRate, tenureMonths, startDate = new Date()) => {
  const { monthlyEmi, totalInterest, totalPayable } = calculateEmi(principal, annualRate, tenureMonths);
  const p = Number(principal);
  const r = Number(annualRate) / 12 / 100;
  const n = Number(tenureMonths);

  let currentBalance = p;
  const installments = [];

  for (let i = 1; i <= n; i++) {
    // Interest portion for current period
    const interest = Math.round(currentBalance * r * 100) / 100;
    
    // Principal portion for current period
    let principalComponent = Math.round((monthlyEmi - interest) * 100) / 100;

    // Adjust final month rounding differences
    if (i === n || currentBalance - principalComponent < 0) {
      principalComponent = currentBalance;
    }

    currentBalance = Math.max(0, Math.round((currentBalance - principalComponent) * 100) / 100);

    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i);

    installments.push({
      installmentNumber: i,
      dueDate,
      emiAmount: Math.round((principalComponent + interest) * 100) / 100,
      principal: principalComponent,
      interest,
      remainingBalance: currentBalance,
      status: 'PENDING',
      paidAt: null,
      remarks: '',
    });
  }

  return {
    monthlyEmi,
    totalInterest,
    totalPayable,
    principal: p,
    annualRate,
    tenureMonths: n,
    installments,
  };
};
