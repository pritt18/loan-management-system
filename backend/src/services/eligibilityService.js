import { calculateEmi } from './emiService.js';
import { ANNUAL_INTEREST_RATES } from '../config/constants.js';

export const evaluateEligibility = (application) => {
  const { personalDetails = {}, loanDetails = {}, incomeDetails = {}, documents = [] } = application;

  const rulesBreakdown = [];
  let score = 0;
  const maxScore = 100;

  // 1. AGE CHECK (Minimum 21 years old, Maximum 65 years at maturity)
  let age = null;
  let agePass = false;
  let ageMessage = '';

  if (personalDetails.dateOfBirth) {
    const dob = new Date(personalDetails.dateOfBirth);
    const today = new Date();
    age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }

    if (age >= 21 && age <= 65) {
      agePass = true;
      score += 20;
      ageMessage = `Applicant age is ${age} years (Acceptable range: 21–65 years)`;
    } else if (age < 21) {
      ageMessage = `Applicant age is ${age} years (Minimum requirement is 21 years)`;
    } else {
      ageMessage = `Applicant age is ${age} years (Exceeds maximum allowable age of 65 years)`;
    }
  } else {
    ageMessage = 'Date of birth is not specified';
  }

  rulesBreakdown.push({
    ruleKey: 'AGE_VERIFICATION',
    ruleName: 'Age Eligibility Criteria',
    passed: agePass,
    message: ageMessage,
    weight: 20,
    details: { age, minAllowed: 21, maxAllowed: 65 },
  });

  // 2. MINIMUM MONTHLY INCOME CHECK
  const monthlyIncome = Number(incomeDetails.monthlyIncome) || 0;
  const loanType = loanDetails.loanType || 'PERSONAL';
  const minIncomeThresholds = {
    PERSONAL: 25000,
    HOME: 35000,
    VEHICLE: 20000,
    BUSINESS: 40000,
  };

  const minRequired = minIncomeThresholds[loanType] || 25000;
  const incomePass = monthlyIncome >= minRequired;
  if (incomePass) {
    score += 20;
  }

  rulesBreakdown.push({
    ruleKey: 'MINIMUM_INCOME',
    ruleName: 'Monthly Income Threshold',
    passed: incomePass,
    message: incomePass
      ? `Reported income of ₹${monthlyIncome.toLocaleString('en-IN')} meets threshold of ₹${minRequired.toLocaleString('en-IN')}`
      : `Reported income of ₹${monthlyIncome.toLocaleString('en-IN')} is below required ₹${minRequired.toLocaleString('en-IN')} for ${loanType} loan`,
    weight: 20,
    details: { monthlyIncome, minRequired, loanType },
  });

  // 3. DEBT-TO-INCOME (DTI / FOIR) RATIO CHECK
  const interestRate = loanDetails.interestRate || ANNUAL_INTEREST_RATES[loanType] || 12.0;
  const tenureMonths = Number(loanDetails.tenureMonths) || 12;
  const loanAmount = Number(loanDetails.amount) || 0;
  const { monthlyEmi } = calculateEmi(loanAmount, interestRate, tenureMonths);

  const existingDebts = Number(incomeDetails.existingMonthlyDebts) || 0;
  const totalMonthlyObligations = existingDebts + monthlyEmi;
  const dtiRatio = monthlyIncome > 0 ? (totalMonthlyObligations / monthlyIncome) * 100 : 100;
  const roundedDti = Math.round(dtiRatio * 10) / 10;

  // Maximum allowed FOIR is 50% (55% for Home loan)
  const maxAllowedDti = loanType === 'HOME' ? 55 : 50;
  const dtiPass = dtiRatio <= maxAllowedDti && monthlyIncome > 0;
  if (dtiPass) {
    score += 25;
  } else if (dtiRatio <= maxAllowedDti + 10) {
    // Borderline gets partial credit
    score += 10;
  }

  rulesBreakdown.push({
    ruleKey: 'DEBT_TO_INCOME_RATIO',
    ruleName: 'Debt-to-Income / FOIR Ratio',
    passed: dtiPass,
    message: dtiPass
      ? `DTI ratio is ${roundedDti}% (Below maximum threshold of ${maxAllowedDti}%)`
      : `DTI ratio is ${roundedDti}% (Exceeds maximum prudent limit of ${maxAllowedDti}%)`,
    weight: 25,
    details: {
      proposedEmi: monthlyEmi,
      existingDebts,
      totalMonthlyObligations,
      dtiRatio: roundedDti,
      maxAllowedDti,
    },
  });

  // 4. LOAN AMOUNT TO ANNUAL INCOME MULTIPLIER
  const annualIncome = monthlyIncome * 12;
  const loanToIncomeMultiplier = annualIncome > 0 ? loanAmount / annualIncome : 999;
  const maxMultipliers = {
    PERSONAL: 2.5,
    VEHICLE: 3.5,
    HOME: 6.0,
    BUSINESS: 3.0,
  };
  const maxMultiplier = maxMultipliers[loanType] || 3.0;
  const multiplierPass = loanToIncomeMultiplier <= maxMultiplier && annualIncome > 0;
  if (multiplierPass) {
    score += 15;
  }

  rulesBreakdown.push({
    ruleKey: 'LOAN_TO_INCOME_MULTIPLIER',
    ruleName: 'Loan to Annual Income Multiplier',
    passed: multiplierPass,
    message: multiplierPass
      ? `Loan amount is ${(Math.round(loanToIncomeMultiplier * 10) / 10)}x annual income (Limit: ${maxMultiplier}x)`
      : `Loan amount is ${(Math.round(loanToIncomeMultiplier * 10) / 10)}x annual income (Exceeds limit of ${maxMultiplier}x)`,
    weight: 15,
    details: {
      loanAmount,
      annualIncome,
      multiplier: Math.round(loanToIncomeMultiplier * 10) / 10,
      maxMultiplier,
    },
  });

  // 5. MANDATORY DOCUMENTS COMPLETENESS CHECK
  const hasIdProof = documents.some((doc) => doc.documentType === 'ID_PROOF');
  const hasIncomeProof = documents.some((doc) => doc.documentType === 'INCOME_PROOF');
  const docsPass = hasIdProof && hasIncomeProof;
  if (docsPass) {
    score += 10;
  } else if (hasIdProof || hasIncomeProof) {
    score += 5;
  }

  rulesBreakdown.push({
    ruleKey: 'DOCUMENT_COMPLETENESS',
    ruleName: 'Mandatory Documents Verification',
    passed: docsPass,
    message: docsPass
      ? 'All mandatory verification documents (ID proof and Income proof) are uploaded'
      : `Missing documents: ${!hasIdProof ? 'ID Proof' : ''} ${!hasIncomeProof ? 'Income Proof' : ''}`.trim(),
    weight: 10,
    details: { hasIdProof, hasIncomeProof, totalUploaded: documents.length },
  });

  // 6. PAN NUMBER FORMAT INTEGRITY
  const pan = (personalDetails.panNumber || '').trim().toUpperCase();
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  const panPass = panRegex.test(pan);
  if (panPass) {
    score += 10;
  }

  rulesBreakdown.push({
    ruleKey: 'PAN_INTEGRITY',
    ruleName: 'PAN / Tax ID Format Verification',
    passed: panPass,
    message: panPass
      ? `Valid PAN format (${pan})`
      : 'Invalid or missing Indian Permanent Account Number (PAN) format',
    weight: 10,
    details: { panProvided: pan || 'None' },
  });

  // OVERALL DETERMINATION
  const criticalPass = agePass && incomePass && dtiPass;
  let verdict = 'INELIGIBLE';
  let isEligible = false;

  if (criticalPass && docsPass && score >= 70) {
    verdict = 'ELIGIBLE';
    isEligible = true;
  } else if (score >= 50 && (!docsPass || !multiplierPass)) {
    verdict = 'MORE_INFO_NEEDED';
    isEligible = false;
  } else {
    verdict = 'HIGH_RISK_INELIGIBLE';
    isEligible = false;
  }

  return {
    isEvaluated: true,
    isEligible,
    verdict,
    score,
    maxScore,
    rulesBreakdown,
    evaluatedAt: new Date(),
  };
};
