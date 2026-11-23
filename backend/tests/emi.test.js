import { describe, it, expect } from 'vitest';
import { calculateEmi, generateRepaymentSchedule } from '../src/services/emiService.js';

describe('EMI Calculation Engine', () => {
  it('should correctly calculate monthly EMI for personal loan', () => {
    // Principal: 1,00,000, Rate: 12% p.a. (1% monthly), Tenure: 12 months
    // Standard EMI formula: 100000 * 0.01 * (1.01^12) / ((1.01^12) - 1) = 8,884.88
    const result = calculateEmi(100000, 12, 12);
    expect(result.monthlyEmi).toBe(8884.88);
    expect(result.totalPayable).toBe(106618.56);
    expect(result.totalInterest).toBe(6618.56);
  });

  it('should correctly handle zero interest or edge cases', () => {
    const result = calculateEmi(120000, 0, 12);
    expect(result.monthlyEmi).toBe(10000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayable).toBe(120000);
  });

  it('should generate accurate full amortization repayment schedule', () => {
    const principal = 200000;
    const rate = 10;
    const tenure = 24;

    const schedule = generateRepaymentSchedule(principal, rate, tenure, new Date('2026-01-01'));

    expect(schedule.installments).toHaveLength(tenure);
    expect(schedule.installments[0].installmentNumber).toBe(1);
    expect(schedule.installments[tenure - 1].installmentNumber).toBe(tenure);

    // Final installment should bring remaining balance to 0
    const lastInstallment = schedule.installments[tenure - 1];
    expect(lastInstallment.remainingBalance).toBe(0);

    // Sum of principal components should equal initial loan principal
    const sumPrincipal = schedule.installments.reduce((acc, inst) => acc + inst.principal, 0);
    expect(Math.round(sumPrincipal)).toBe(principal);
  });
});
