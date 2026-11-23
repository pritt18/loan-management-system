import { describe, it, expect } from 'vitest';
import { evaluateEligibility } from '../src/services/eligibilityService.js';

describe('Deterministic Rule-Based Eligibility Engine', () => {
  const eligibleApplication = {
    personalDetails: {
      fullName: 'Vikram Seth',
      dateOfBirth: '1995-05-10', // ~31 years old
      panNumber: 'ABCDE1234F',
    },
    loanDetails: {
      loanType: 'PERSONAL',
      amount: 200000,
      tenureMonths: 24,
      interestRate: 12.5,
    },
    incomeDetails: {
      monthlyIncome: 80000,
      existingMonthlyDebts: 5000,
      employmentType: 'SALARIED',
      employerOrBusinessName: 'Tech Corp',
    },
    documents: [
      { documentType: 'ID_PROOF', originalName: 'pan.pdf' },
      { documentType: 'INCOME_PROOF', originalName: 'salary.pdf' },
    ],
  };

  it('should pass an application meeting all credit underwriting criteria', () => {
    const result = evaluateEligibility(eligibleApplication);

    expect(result.isEvaluated).toBe(true);
    expect(result.isEligible).toBe(true);
    expect(result.verdict).toBe('ELIGIBLE');
    expect(result.score).toBeGreaterThanOrEqual(70);

    const ageRule = result.rulesBreakdown.find((r) => r.ruleKey === 'AGE_VERIFICATION');
    expect(ageRule.passed).toBe(true);

    const incomeRule = result.rulesBreakdown.find((r) => r.ruleKey === 'MINIMUM_INCOME');
    expect(incomeRule.passed).toBe(true);

    const dtiRule = result.rulesBreakdown.find((r) => r.ruleKey === 'DEBT_TO_INCOME_RATIO');
    expect(dtiRule.passed).toBe(true);

    const docsRule = result.rulesBreakdown.find((r) => r.ruleKey === 'DOCUMENT_COMPLETENESS');
    expect(docsRule.passed).toBe(true);
  });

  it('should fail when applicant is underage (< 21 years old)', () => {
    const underageApp = {
      ...eligibleApplication,
      personalDetails: {
        ...eligibleApplication.personalDetails,
        dateOfBirth: '2010-01-01', // ~16 years old
      },
    };

    const result = evaluateEligibility(underageApp);
    const ageRule = result.rulesBreakdown.find((r) => r.ruleKey === 'AGE_VERIFICATION');
    expect(ageRule.passed).toBe(false);
    expect(result.isEligible).toBe(false);
  });

  it('should fail when debt-to-income (DTI) ratio is excessive', () => {
    const highDebtApp = {
      ...eligibleApplication,
      incomeDetails: {
        ...eligibleApplication.incomeDetails,
        monthlyIncome: 30000,
        existingMonthlyDebts: 25000, // Debts already consume >80% of income
      },
    };

    const result = evaluateEligibility(highDebtApp);
    const dtiRule = result.rulesBreakdown.find((r) => r.ruleKey === 'DEBT_TO_INCOME_RATIO');
    expect(dtiRule.passed).toBe(false);
    expect(result.isEligible).toBe(false);
  });

  it('should flag missing mandatory documents', () => {
    const missingDocsApp = {
      ...eligibleApplication,
      documents: [], // No documents uploaded
    };

    const result = evaluateEligibility(missingDocsApp);
    const docsRule = result.rulesBreakdown.find((r) => r.ruleKey === 'DOCUMENT_COMPLETENESS');
    expect(docsRule.passed).toBe(false);
    expect(result.isEligible).toBe(false);
  });

  it('should fail if PAN format is invalid', () => {
    const badPanApp = {
      ...eligibleApplication,
      personalDetails: {
        ...eligibleApplication.personalDetails,
        panNumber: 'INVALID_PAN_123',
      },
    };

    const result = evaluateEligibility(badPanApp);
    const panRule = result.rulesBreakdown.find((r) => r.ruleKey === 'PAN_INTEGRITY');
    expect(panRule.passed).toBe(false);
  });
});
