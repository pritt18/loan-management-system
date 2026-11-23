export const generateLoanSummaryCsv = (application, repaymentSchedule) => {
  const p = application.personalDetails || {};
  const l = application.loanDetails || {};
  const i = application.incomeDetails || {};

  const lines = [];
  lines.push('=== LOAN APPLICATION & SANCTION SUMMARY ===');
  lines.push(`Application Number,${application.applicationNumber}`);
  lines.push(`Application Date,${new Date(application.createdAt).toLocaleDateString()}`);
  lines.push(`Status,${application.status}`);
  lines.push('');
  lines.push('--- APPLICANT DETAILS ---');
  lines.push(`Full Name,"${p.fullName || ''}"`);
  lines.push(`Date of Birth,${p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().split('T')[0] : ''}`);
  lines.push(`PAN Number,${p.panNumber || ''}`);
  lines.push(`Phone,${p.phone || ''}`);
  lines.push(`Address,"${p.address?.street || ''}, ${p.address?.city || ''}, ${p.address?.state || ''} - ${p.address?.pincode || ''}"`);
  lines.push('');
  lines.push('--- EMPLOYMENT & INCOME ---');
  lines.push(`Employment Type,${i.employmentType || ''}`);
  lines.push(`Employer / Business,"${i.employerOrBusinessName || ''}"`);
  lines.push(`Monthly Income (INR),${i.monthlyIncome || 0}`);
  lines.push(`Existing Monthly Debts (INR),${i.existingMonthlyDebts || 0}`);
  lines.push('');
  lines.push('--- LOAN SANCTION DETAILS ---');
  lines.push(`Loan Type,${l.loanType || ''}`);
  lines.push(`Principal Amount (INR),${l.amount || 0}`);
  lines.push(`Tenure (Months),${l.tenureMonths || 0}`);
  lines.push(`Annual Interest Rate (%),${l.interestRate || 0}`);
  lines.push(`Estimated Monthly EMI (INR),${l.estimatedEmi || 0}`);
  lines.push(`Loan Purpose,"${l.purpose || ''}"`);

  if (repaymentSchedule && repaymentSchedule.installments?.length > 0) {
    lines.push('');
    lines.push('--- REPAYMENT SCHEDULE (AMORTIZATION) ---');
    lines.push('Installment #,Due Date,EMI (INR),Principal (INR),Interest (INR),Remaining Balance (INR),Status,Payment Date');
    for (const inst of repaymentSchedule.installments) {
      lines.push(
        `${inst.installmentNumber},${new Date(inst.dueDate).toLocaleDateString('en-GB')},${inst.emiAmount},${inst.principal},${inst.interest},${inst.remainingBalance},${inst.status},${inst.paidAt ? new Date(inst.paidAt).toLocaleDateString('en-GB') : '-'}`
      );
    }
  }

  return lines.join('\n');
};
