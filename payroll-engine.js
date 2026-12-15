/* NightBudget payroll calculation engine, 2026/27 England, monthly, weekly, fortnightly and four-weekly estimates.
 * Independent of UI and localStorage. This is a budgeting estimate, NOT payroll software.
 * Sources: GOV.UK employer rates 2026/27; TPR qualifying earnings 2026/27.
 */
'use strict';
const NightBudgetPayroll = (() => {
  const RULES = Object.freeze({
    taxYear:'2026/27', personalAllowance:12570, basicBand:37700, additionalThreshold:125140,
    ni:{monthly:{lower:1048,upper:4189},weekly:{lower:242,upper:967},fortnightly:{lower:484,upper:1934},fourweekly:{lower:968,upper:3868}},
    pension:{monthly:{lower:520,upper:4189},weekly:{lower:120,upper:967},fortnightly:{lower:240,upper:1934},fourweekly:{lower:480,upper:3867}},
    loans:{plan1:26900,plan2:29385,plan4:33795,plan5:25000,postgraduate:21000}
  });
  const round = x => Math.round((x + Number.EPSILON)*100)/100;
  const clamp = x => Math.max(0, Number(x)||0);
  const pensionBase = (earnings,method,period) => method==='qualifying' ? Math.max(0,Math.min(earnings,RULES.pension[period].upper)-RULES.pension[period].lower) : method==='none'?0:earnings;
  function taxForAnnualTaxable(taxable,allowance){
    const x=Math.max(0,taxable-allowance);
    const higherStart=Math.max(RULES.basicBand,RULES.additionalThreshold-allowance);
    return Math.min(x,RULES.basicBand)*.2 + Math.max(0,Math.min(x,higherStart)-RULES.basicBand)*.4 + Math.max(0,x-higherStart)*.45;
  }
  function calculate(options={}) {
    const {gross=0,period='monthly',taxCode='1257L',niCategory='A',pensionMethod='qualifying',pensionRelief='netPay',employeePensionRate=5,employerPensionRate=3,studentPlan='none',postgraduate=false,yearToDate=null,nonCumulative=false,preTaxAdjustment=0,postTaxDeduction=0}=options;
    if(!['monthly','weekly','fortnightly','fourweekly'].includes(period))throw Error('Unsupported pay frequency');
    if(!['A','J','C'].includes(niCategory))throw Error('Supported NI categories: A, J, C');
    if(!['none','qualifying','full'].includes(pensionMethod))throw Error('Invalid pension earnings basis');
    if(!['netPay','reliefAtSource','salarySacrifice'].includes(pensionRelief))throw Error('Invalid pension relief method');
    if(!['none','plan1','plan2','plan4','plan5'].includes(studentPlan))throw Error('Invalid student plan');
    const g=clamp(gross), periods=({monthly:12,weekly:52,fortnightly:26,fourweekly:13})[period];
    const earningsAdjustment=Math.min(g,clamp(preTaxAdjustment));
    const afterTaxAdjustment=clamp(postTaxDeduction);
    const assessableGross=round(g-earningsAdjustment);
    const code=String(taxCode).toUpperCase().trim();
    const allowances={'1257L':12570,'1383M':13830,'1131N':11310,'BR':0,'D0':0,'D1':0};
    const match=code.match(/^(\d{1,4})L$/);
    if(match)allowances[code]=Number(match[1])*10;
    if(!(code in allowances))throw Error('Unsupported tax code');
    const base=pensionBase(assessableGross,pensionMethod,period);
    const pensionGross=round(base*clamp(employeePensionRate)/100);
    const employerPension=round(base*clamp(employerPensionRate)/100);
    const employeePension=pensionRelief==='reliefAtSource'?round(pensionGross*.8):pensionGross;
    const sacrificed=pensionRelief==='salarySacrifice'?pensionGross:0;
    const taxablePay=Math.max(0,assessableGross-sacrificed-(pensionRelief==='netPay'?pensionGross:0));
    const niPay=Math.max(0,assessableGross-sacrificed);
    const allowance=allowances[code];
    let tax;
    if(!nonCumulative && yearToDate && Number.isInteger(yearToDate.periodNumber) && yearToDate.periodNumber>=1 && yearToDate.periodNumber<=periods && (match!==null || ['1383M','1131N'].includes(code))){
      const n=yearToDate.periodNumber;
      const previousTaxable=clamp(yearToDate.previousTaxablePay);
      const previousTax=clamp(yearToDate.previousTaxPaid);
      const cumulativeAnnualEquivalent=(previousTaxable+taxablePay)*periods/n;
      const cumulativeTax=taxForAnnualTaxable(cumulativeAnnualEquivalent,allowance)*n/periods;
      tax=round(cumulativeTax-previousTax); // can be negative (PAYE refund)
    } else if(nonCumulative && period==='monthly' && match && (taxablePay*periods-allowance)<=RULES.basicBand) {
      // 2026/27 PAYE month-1 basic-band table behaviour: round free pay up to a pound,
      // round taxable pay down to a pound, then apply 20%.
      const freePay=Math.ceil(allowance/periods);
      tax=round(Math.max(0,Math.floor(taxablePay)-freePay)*.20);
    } else if(code==='BR'||code==='D0'||code==='D1') {
      tax=round(taxablePay*({BR:.2,D0:.4,D1:.45}[code]));
    } else {
      tax=round(taxForAnnualTaxable(taxablePay*periods,allowance)/periods);
    }
    const thresholds=RULES.ni[period];
    const rates={A:[.08,.02],J:[.02,.02],C:[0,0]}[niCategory];
    const ni=round(Math.max(0,Math.min(niPay,thresholds.upper)-thresholds.lower)*rates[0]+Math.max(0,niPay-thresholds.upper)*rates[1]);
    // Student loan earnings normally use the NI earnings definition; do not reduce for net-pay pensions.
    const student=studentPlan==='none'?0:Math.floor(Math.max(0,niPay-RULES.loans[studentPlan]/periods)*.09);
    const postgrad=postgraduate?Math.floor(Math.max(0,niPay-RULES.loans.postgraduate/periods)*.06):0;
    const takeHome=round(assessableGross-afterTaxAdjustment-sacrificed-(pensionRelief==='salarySacrifice'?0:employeePension)-tax-ni-student-postgrad);
    return {gross:g,assessableGross,preTaxAdjustment:earningsAdjustment,postTaxDeduction:afterTaxAdjustment,taxablePay:round(taxablePay),niPay:round(niPay),tax,ni,employeePension,employerPension,pensionGross,salarySacrifice:sacrificed,studentLoan:student,postgraduateLoan:postgrad,takeHome,period,taxYear:RULES.taxYear,estimated:true};
  }
  return {calculate,RULES};
})();
if(typeof module!=='undefined' && module.exports)module.exports=NightBudgetPayroll;
