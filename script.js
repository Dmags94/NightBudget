"use strict";

const STORAGE_KEY = "nightBudget.v1.5.0";
const OLD_KEYS = ["nightBudget.v1.4.2", "nightBudget.v1.4.1", "nightBudget.v1.4.0", "nightBudget.v1.3.2", "nightBudget.v1.3.1", "nightBudget.v1.3.0", "nightBudget.v1.2.6", "nightBudget.v1.2.5", "nightBudget.v1.2.4", "nightBudget.v1.2.3", "nightBudget.v1.2.2", "nightBudget.v1.2.1", "nightBudget.v1.2.0", "nightBudget.v1.1.0", "nightBudget.v1.0.0", "nightBudget.v0.9.9.1", "nightBudget.v0.9.9", "nightBudget.v0.9.6", "nightBudget.v0.9.5", "nightBudget.v0.9.2", "nightBudget.v0.9.1", "nightBudget.v0.9", "nightBudget.v0.8", "nightBudget.v0.7"];

const loanPlans = {
  none: { threshold: Infinity, rate: 0 },
  plan1: { threshold: 2241.66, rate: 0.09 },
  plan2: { threshold: 2448.75, rate: 0.09 },
  plan4: { threshold: 2816.25, rate: 0.09 },
  plan5: { threshold: 2083.33, rate: 0.09 },
  postgraduate: { threshold: 1750, rate: 0.06 }
};

const defaults = {
  page: "dashboard",
  setupComplete: false,
  payFrequency: "monthly",
  statusMonth: "2026-12",
  paydayDate: "",
  currentBalance: 0,
  incomeMode: "manual",
  monthlyIncome: 0,
  shift: {
    hourlyPay: 0,
    hoursPerShift: 0,
    shiftsPerMonth: 0,
    sleepInsPerMonth: 0,
    sleepInRate: 0,
    overtimeHours: 0,
    overtimeRate: 0
  },
  deductions: { enabled: true, taxRate: 20, taxCode: "1257L", pensionRate: 5, loanPlan: "none", niCategory:"A", pensionBasis:"qualifying", pensionRelief:"netPay", employerRate:3, postgraduate:false, useYtd:false, periodNumber:1, previousTaxable:0, previousTax:0, pensionPreset:"custom", nonCumulative:false, preTaxAdjustment:0, postTaxDeduction:0 },
  individualShifts: [],
  bills: [],
  savingsGoals: []
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const el = {
  pages: $$(".page"),
  pageButtons: $$('[data-page]'),
  currentMonth: $("#currentMonth"),
  balance: $("#currentBalance"),
  paydayDate: null,
  incomePaydayDate: $("#incomePaydayDate"),
  incomePaydayLabel: $("#incomePaydayLabel"),
  incomePaydayError: $("#incomePaydayError"),
  dashboardBalance: $("#dashboardBalance"),
  dashboardUnpaid: $("#dashboardUnpaid"),
  dashboardAfterUnpaid: $("#dashboardAfterUnpaid"),
  dashboardPayday: $("#dashboardPayday"),
  unpaidCaption: $("#unpaidCaption"),
  upcomingBills: $("#upcomingBills"),
  dashboardSavingsList: $("#dashboardSavingsList"),
  gettingStarted: $("#gettingStarted"),
  incomeModes: $$('input[name="incomeMode"]'),
  manualIncomeSection: $("#manualIncomeSection"),
  shiftIncomeSection: $("#shiftIncomeSection"),
  monthlyIncome: $("#monthlyIncome"),
  hourlyPay: $("#hourlyPay"),
  hoursPerShift: $("#hoursPerShift"),
  shiftsPerMonth: $("#shiftsPerMonth"),
  sleepInsPerMonth: $("#sleepInsPerMonth"),
  sleepInRate: $("#sleepInRate"),
  overtimeHours: $("#overtimeHours"),
  overtimeRate: $("#overtimeRate"),
  applyDeductions: $("#applyDeductions"),
  taxRate: $("#taxRate"),
  pensionRate: $("#pensionRate"),
  loanPlan: $("#loanPlan"),
  basicPay: $("#basicPay"),
  sleepPay: $("#sleepPay"),
  overtimePay: $("#overtimePay"),
  grossPay: $("#grossPay"),
  taxAmount: $("#taxAmount"),
  pensionAmount: $("#pensionAmount"),
  loanAmount: $("#loanAmount"),
  takeHomePay: $("#takeHomePay"),
  projectionIncome: $("#projectionIncome"),
  projectionBills: $("#projectionBills"),
  projectionBillCount: $("#projectionBillCount"),
  projectionRemainder: $("#projectionRemainder"),
  projectionRemainderCard: $("#projectionRemainderCard"),
  allocationPercent: $("#allocationPercent"),
  progressFill: $("#progressFill"),
  allocationBills: $("#allocationBills"),
  allocationIncome: $("#allocationIncome"),
  allocationMessage: $("#allocationMessage"),
  shortfallWarning: $("#shortfallWarning"),
  shortfallMessage: $("#shortfallMessage"),
  budgetMonthLabel: $("#budgetMonthLabel"), previousMonth: $("#previousMonth"), startNextMonth: $("#startNextMonth"),
  showBillForm: $("#showBillForm"), hideBillForm: $("#hideBillForm"), billFormCard: $("#billFormCard"), billForm: $("#billForm"), billFormTitle: $("#billFormTitle"), saveBillButton: $("#saveBillButton"), billName: $("#billName"), billAmount: $("#billAmount"), billDueDay: $("#billDueDay"), billRepeat: $("#billRepeat"), billPaid: $("#billPaid"), billError: $("#billError"), billFilter: $("#billFilter"), billList: $("#billList"), emptyBills: $("#emptyBills"), emptyAddBill: $("#emptyAddBill"), totalBills: $("#totalBills"), totalUnpaid: $("#totalUnpaid"), totalPaid: $("#totalPaid"),
  showSavingsForm: $("#showSavingsForm"), hideSavingsForm: $("#hideSavingsForm"), savingsFormCard: $("#savingsFormCard"), savingsForm: $("#savingsForm"), savingsFormTitle: $("#savingsFormTitle"), saveGoalButton: $("#saveGoalButton"), goalName: $("#goalName"), goalTarget: $("#goalTarget"), goalSaved: $("#goalSaved"), goalTargetMonth: $("#goalTargetMonth"), goalTargetYear: $("#goalTargetYear"), savingsError: $("#savingsError"), savingsList: $("#savingsList"), emptySavings: $("#emptySavings"), emptyAddGoal: $("#emptyAddGoal"), totalSaved: $("#totalSaved"), totalSavingsTargets: $("#totalSavingsTargets"), totalStillToSave: $("#totalStillToSave"),
  resetData: $("#resetData"),
  toast: $("#toast"), confirmModal: $("#confirmModal"), confirmTitle: $("#confirmTitle"), confirmMessage: $("#confirmMessage"), confirmCancel: $("#confirmCancel"), confirmDelete: $("#confirmDelete")
};

const number = (value) => { const n = Number.parseFloat(value); return Number.isFinite(n) ? n : 0; };
const positive = (value) => Math.max(0, number(value));
const money = (value) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(value);
const newId = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random()}`;

function currentMonthKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
}

function todayDateString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) for (const key of OLD_KEYS) { raw = localStorage.getItem(key); if (raw) break; }
    if (!raw) return structuredClone(defaults);
    const old = JSON.parse(raw);
    const oldShift = old.shift || {};
    return {
      setupComplete: old.setupComplete !== false,
      payFrequency: old.payFrequency || "monthly",
      page: ["dashboard", "income", "bills", "savings", "settings"].includes(old.page || old.currentPage) ? (old.page || old.currentPage) : "dashboard",
      statusMonth: old.statusMonth || currentMonthKey(),
      paydayDate: old.paydayDate || "",
      currentBalance: number(old.currentBalance),
      incomeMode: ["manual","shift","individual"].includes(old.incomeMode) ? old.incomeMode : "manual",
      monthlyIncome: positive(old.monthlyIncome),
      shift: { hourlyPay: positive(oldShift.hourlyPay), hoursPerShift: positive(oldShift.hoursPerShift), shiftsPerMonth: positive(oldShift.shiftsPerMonth), sleepInsPerMonth: positive(oldShift.sleepInsPerMonth), sleepInRate: positive(oldShift.sleepInRate ?? oldShift.allowancePerShift), overtimeHours: positive(oldShift.overtimeHours), overtimeRate: positive(oldShift.overtimeRate) },
      deductions: { enabled: old.deductions?.enabled !== false, taxRate: positive(old.deductions?.taxRate ?? 20), pensionRate: positive(old.deductions?.pensionRate ?? 5), loanPlan: old.deductions?.loanPlan || old.deductions?.studentLoanPlan || "none", taxCode: old.deductions?.taxCode || "1257L", niCategory:old.deductions?.niCategory||"A", pensionBasis:old.deductions?.pensionBasis||"qualifying", pensionRelief:old.deductions?.pensionRelief||"netPay", employerRate:positive(old.deductions?.employerRate??3), postgraduate:Boolean(old.deductions?.postgraduate), useYtd:Boolean(old.deductions?.useYtd), periodNumber:Math.max(1,Math.min(12,Number(old.deductions?.periodNumber)||1)), previousTaxable:positive(old.deductions?.previousTaxable), previousTax:positive(old.deductions?.previousTax), pensionPreset:old.deductions?.pensionPreset||"custom", nonCumulative:Boolean(old.deductions?.nonCumulative), preTaxAdjustment:positive(old.deductions?.preTaxAdjustment), postTaxDeduction:positive(old.deductions?.postTaxDeduction) },
      individualShifts: Array.isArray(old.individualShifts) ? old.individualShifts : (Array.isArray(old.shiftEntries) ? old.shiftEntries : []),
      bills: (old.bills || old.expenses || []).map((b) => ({ id: b.id || newId(), name: String(b.name || "Bill"), amount: positive(b.amount), dueDay: Math.min(31, Math.max(1, Number.parseInt(b.dueDay || 1))), paid: Boolean(b.paid), repeat: b.repeat === "oneOff" ? "oneOff" : "monthly", createdMonth: b.createdMonth || currentMonthKey(), type: b.type === "savings" ? "savings" : "regular", goalId: b.goalId || "" })),
      savingsGoals: (old.savingsGoals || []).map((g) => ({ id: g.id || newId(), name: String(g.name || "Goal"), target: positive(g.target), saved: positive(g.saved), targetDate: g.targetDate || "" }))
    };
  } catch { return structuredClone(defaults); }
}

// Budget state stays in memory until an account is authenticated.
// Legacy local budgets are offered for explicit import, never silently uploaded.
let state = structuredClone(defaults);
state.statusMonth = currentMonthKey();
let accountMode = 'locked';
let accountSaveHook = null;
function setAccountMode(mode){ accountMode=mode; }
function replaceBudgetState(raw){
  // Reuse the existing validation and migration logic without persisting account data.
  const original=localStorage.getItem(STORAGE_KEY);
  try {
    localStorage.setItem(STORAGE_KEY,JSON.stringify(raw));
    state=loadState();
  } finally {
    if(original===null)localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY,original);
  }
  fill();renderAll();showPage(state.page);
}
function resetBudgetInMemory(){state=structuredClone(defaults);state.statusMonth=currentMonthKey();fill();renderAll();showPage('dashboard');}
function getBudgetSnapshot(){return structuredClone(state);}
function setCloudSaveHook(fn){accountSaveHook=fn;}
function getLegacyBudget(){
  for(const key of OLD_KEYS){
    const raw=localStorage.getItem(key);
    if(raw){try{return JSON.parse(raw);}catch{continue;}}
  }
  return null;
}


function resetRecurringBillsForNewMonth() {
  const month = currentMonthKey();
  if (state.statusMonth === month) return;

  state.bills.forEach((bill) => {
    if (bill.repeat === "monthly") bill.paid = false;
  });

  state.statusMonth = month;
  save();
}

let editingBillId = null;
let editingGoalId = null;
let confirmAction = null;
let toastTimer = null;

function save() { if(accountMode==='signed-in' && accountSaveHook)accountSaveHook(); }
function selectedShifts(){return (state.individualShifts||[]).filter(s=>s.date?.startsWith(state.statusMonth));}
function basicPay(){return state.incomeMode==='individual'?selectedShifts().reduce((n,s)=>n+positive(s.hours)*positive(s.wage??state.shift.hourlyPay),0):state.shift.hourlyPay*state.shift.hoursPerShift*state.shift.shiftsPerMonth;}
function sleepPay(){return state.incomeMode==='individual'?selectedShifts().reduce((n,s)=>n+positive(s.sleep)*positive(s.sleepRate??state.shift.sleepInRate),0):state.shift.sleepInRate*state.shift.sleepInsPerMonth;}
function overtimePay(){return state.incomeMode==='individual'?selectedShifts().reduce((n,s)=>n+positive(s.extra),0):state.shift.overtimeHours*state.shift.overtimeRate;}
function grossPay() { return basicPay() + sleepPay() + overtimePay(); }
const PAY_PERIODS={monthly:12,weekly:52,fortnightly:26,fourweekly:13};
function payPeriods(){return PAY_PERIODS[state.payFrequency]||12;}
function monthlyPayFactor(){return payPeriods()/12;}
function payrollPeriodName(){return {monthly:'Monthly',weekly:'Weekly',fortnightly:'Every two weeks',fourweekly:'Every four weeks'}[state.payFrequency]||'Monthly';}
// A saved payday is the cadence anchor. Calendar-month cash flow uses actual payday counts.
function budgetPaydays(){
 const days={weekly:7,fortnightly:14,fourweekly:28}[state.payFrequency];
 if(!days||!/^\d{4}-\d{2}-\d{2}$/.test(state.paydayDate||''))return null;
 const [y,m]=state.statusMonth.split('-').map(Number);
 const begin=Date.UTC(y,m-1,1),finish=Date.UTC(y,m,1);
 const anchor=Date.parse(state.paydayDate+'T12:00:00Z');
 if(!Number.isFinite(anchor))return null;
 const step=days*86400000;
 const first=anchor+Math.ceil((begin-anchor)/step)*step;
 const dates=[];
 for(let date=first;date<finish&&dates.length<6;date+=step)dates.push(new Date(date).toISOString().slice(0,10));
 return dates;
}
function deductions(){
  const gross=grossPay()/monthlyPayFactor();
  if(!state.deductions.enabled){
    const a=state.adjustmentsByMonth?.[state.statusMonth] || {};
    const pre=Math.min(gross,positive(a.preTaxAdjustment)/monthlyPayFactor()),post=positive(a.postTaxDeduction)/monthlyPayFactor();
    return {preTaxAdjustment:pre,postTaxDeduction:post,assessableGross:gross-pre,tax:0,ni:0,pension:0,loan:0,postgraduate:0,employerPension:0,takeHome:gross-pre-post};
  }
  const d=state.deductions;
  const monthlyAdjustments=state.adjustmentsByMonth?.[state.statusMonth] || {preTaxAdjustment:0,postTaxDeduction:0};
  const factor=monthlyPayFactor();
  try{
    const result=NightBudgetPayroll.calculate({gross,period:state.payFrequency||'monthly',taxCode:d.taxCode,nonCumulative:d.nonCumulative,preTaxAdjustment:positive(monthlyAdjustments.preTaxAdjustment)/factor,postTaxDeduction:positive(monthlyAdjustments.postTaxDeduction)/factor,niCategory:d.niCategory,pensionMethod:d.pensionBasis,pensionRelief:d.pensionRelief,employeePensionRate:d.pensionRate,employerPensionRate:d.employerRate,studentPlan:d.loanPlan==='postgraduate'?'none':d.loanPlan,postgraduate:d.postgraduate||d.loanPlan==='postgraduate',yearToDate:d.useYtd&&!d.nonCumulative?{periodNumber:d.periodNumber,previousTaxablePay:d.previousTaxable,previousTaxPaid:d.previousTax}:null});
    $("#payrollDisclaimer").textContent="Estimate only. Verify against your payslip. PAYE table rounding is validated for W1/M1 basic-rate L codes.";
    return {preTaxAdjustment:result.preTaxAdjustment,postTaxDeduction:result.postTaxDeduction,assessableGross:result.assessableGross,tax:result.tax,ni:result.ni,pension:result.employeePension+result.salarySacrifice,loan:result.studentLoan,postgraduate:result.postgraduateLoan,employerPension:result.employerPension,takeHome:result.takeHome};
  }catch(error){console.error('Payroll estimate unavailable',error);$("#payrollDisclaimer").textContent="Payroll estimate unavailable. Check your tax code and settings.";return {preTaxAdjustment:0,postTaxDeduction:0,assessableGross:gross,tax:0,ni:0,pension:0,loan:0,postgraduate:0,employerPension:0,takeHome:0};}
}
function activeIncome() { return state.incomeMode !== "manual" ? deductions().takeHome*(budgetPaydays()?.length??monthlyPayFactor()) : state.monthlyIncome; }
function billsTotal() { return state.bills.reduce((sum,b)=>sum+b.amount,0); }
function unpaidBills() { return state.bills.filter((b)=>!b.paid); }
function ordinal(day) { const n=day%100; if(n>=11&&n<=13)return `${day}th`; return `${day}${{1:"st",2:"nd",3:"rd"}[day%10]||"th"}`; }
function nextDueDate(day) { const now=new Date(); let d=new Date(now.getFullYear(),now.getMonth(),Math.min(day,new Date(now.getFullYear(),now.getMonth()+1,0).getDate())); if(d<new Date(now.getFullYear(),now.getMonth(),now.getDate())) d=new Date(now.getFullYear(),now.getMonth()+1,Math.min(day,new Date(now.getFullYear(),now.getMonth()+2,0).getDate())); return d; }
function isOverdue(bill) { return !bill.paid && bill.dueDay < new Date().getDate(); }

function showToast(message) { clearTimeout(toastTimer); el.toast.textContent=`✓ ${message}`; el.toast.hidden=false; toastTimer=setTimeout(()=>el.toast.hidden=true,2500); }
function confirm(title, message, action, confirmLabel = "Remove") {
  confirmAction = action;
  el.confirmTitle.textContent = title;
  el.confirmMessage.textContent = message;
  el.confirmDelete.textContent = confirmLabel;
  el.confirmDelete.className = confirmLabel === "Remove" ? "danger-button" : "primary-button";
  el.confirmModal.hidden = false;
}
function closeConfirm() { confirmAction=null; el.confirmModal.hidden=true; }
function showPage(page) { state.page=page; el.pages.forEach((p)=>p.hidden=p.dataset.view!==page); $$(".nav-button").forEach((b)=>b.classList.toggle("active",b.dataset.page===page)); save(); scrollTo({top:0,behavior:"smooth"}); }

function renderIndividualShifts(){const list=$("#individualShiftList");list.replaceChildren();const shifts=selectedShifts().sort((a,b)=>a.date.localeCompare(b.date));for(const s of shifts){const row=document.createElement('div'),label=document.createElement('span'),remove=document.createElement('button');row.className='shift-row';label.textContent=`${s.date} · ${s.hours}h × ${money(s.wage??state.shift.hourlyPay)}/h · ${money(s.hours*(s.wage??state.shift.hourlyPay)+s.sleep*(s.sleepRate??state.shift.sleepInRate)+s.extra)}`;remove.textContent='Remove';remove.type='button';remove.addEventListener('click',()=>{state.individualShifts=state.individualShifts.filter(x=>x.id!==s.id);update();});row.append(label,remove);list.append(row);}$("#individualSummary").textContent=`${shifts.length} shifts · ${shifts.reduce((n,s)=>n+positive(s.hours),0)} hours · ${money(shifts.reduce((n,s)=>n+positive(s.hours)*positive(s.wage??state.shift.hourlyPay)+positive(s.sleep)*positive(s.sleepRate??state.shift.sleepInRate)+positive(s.extra),0))} gross`;}
function goalSaved(g){return g.saved+(state.savingsTransfers||[]).filter(t=>t.goalId===g.id).reduce((n,t)=>n+t.amount,0);}
function syncSavingsTransfer(b){
  if(!state.savingsTransfers)state.savingsTransfers=[];
  const month=state.statusMonth;
  const idx=state.savingsTransfers.findIndex(t=>t.billId===b.id&&t.month===month);
  if(b.paid&&b.type==='savings'&&b.goalId){const transfer={billId:b.id,month,goalId:b.goalId,amount:b.amount};if(idx>=0)state.savingsTransfers[idx]=transfer;else state.savingsTransfers.push(transfer);}
  else if(idx>=0)state.savingsTransfers.splice(idx,1);
}
function populateBillGoals(selected=''){
 const select=$("#billGoal");select.replaceChildren();
 state.savingsGoals.forEach(g=>{const o=document.createElement('option');o.value=g.id;o.textContent=g.name;select.append(o);});
 select.value=selected||state.savingsGoals[0]?.id||'';
 $("#billGoalWrap").hidden=$("#billType").value!=='savings';
}
function renderDashboard() {
  const unpaid=unpaidBills();
  el.dashboardBalance.textContent=money(state.currentBalance);
  el.dashboardUnpaid.textContent=money(unpaid.reduce((s,b)=>s+b.amount,0));
  el.unpaidCaption.textContent=`${unpaid.length} ${unpaid.length===1?"bill":"bills"} still to pay`;
  const unpaidTotal = unpaid.reduce((sum, bill) => sum + bill.amount, 0);
  el.dashboardAfterUnpaid.textContent = money(state.currentBalance - unpaidTotal);
  el.dashboardPayday.textContent = state.paydayDate
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" })
        .format(new Date(`${state.paydayDate}T12:00:00`))
    : "Not set";
  el.upcomingBills.replaceChildren();
  unpaid.sort((a,b)=>a.dueDay-b.dueDay).slice(0,4).forEach((bill)=>{ const row=document.createElement("div"); row.className="upcoming-row"; row.innerHTML="<div><strong></strong><br><small></small></div><strong></strong>"; row.children[0].children[0].textContent=bill.name; row.children[0].children[2].textContent=`${isOverdue(bill)?"Overdue · ":""}Due ${ordinal(bill.dueDay)}`; row.children[1].textContent=money(bill.amount); el.upcomingBills.append(row); });
  if(!unpaid.length) el.upcomingBills.innerHTML='<p class="help">No unpaid bills.</p>';
  el.dashboardSavingsList.replaceChildren();
  state.savingsGoals.slice(0,4).forEach((g)=>{ const actualSaved=goalSaved(g),pct=g.target?Math.min(100,actualSaved/g.target*100):0; const item=document.createElement("div"); item.className="dashboard-goal"; item.innerHTML='<strong></strong><div class="goal-progress"><div></div></div><small></small>'; item.querySelector("strong").textContent=g.name; item.querySelector(".goal-progress div").style.width=`${pct}%`; item.querySelector("small").textContent=`${money(actualSaved)} of ${money(g.target)}`; el.dashboardSavingsList.append(item); });
  if(!state.savingsGoals.length) el.dashboardSavingsList.innerHTML='<p class="help">No savings goals yet.</p>';
  el.gettingStarted.hidden = !(
    state.monthlyIncome === 0 &&
    grossPay() === 0 &&
    state.bills.length === 0 &&
    state.currentBalance === 0 &&
    state.savingsGoals.length === 0
  );
}

function renderIncome() {
  $(".income-net-card").hidden=state.incomeMode==="manual";
  el.manualIncomeSection.hidden=state.incomeMode!=="manual";
  el.shiftIncomeSection.hidden=state.incomeMode==="manual";
  const averageFields=$("#averageShiftFields");
  const individualFields=$("#individualShiftFields");
  averageFields.hidden=state.incomeMode!=="shift";
  individualFields.hidden=state.incomeMode!=="individual";
  averageFields.style.display=state.incomeMode==="shift"?"grid":"none";
  individualFields.style.display=state.incomeMode==="individual"?"block":"none";
  const d=deductions();
  $("#payFrequencyCaption").textContent=payrollPeriodName()+" pay estimate";
  $("#perPaydayTakeHome").textContent=money(d.takeHome);
  $("#monthlyEquivalentTakeHome").textContent=money(d.takeHome*monthlyPayFactor());
  const paydays=budgetPaydays();
  $("#calendarCashFlow").hidden=paydays===null;
  if(paydays!==null){
    $("#calendarPaydays").textContent=paydays.length?paydays.map(date=>new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short'})).join(', '):'No payday this month';
    $("#calendarIncome").textContent=money(d.takeHome*paydays.length);
  }


  $("#payrollGrossBefore").textContent=money(grossPay()/monthlyPayFactor());$("#payrollPreTaxLine").textContent=`−${money(d.preTaxAdjustment)}`;$("#payrollPostTaxLine").textContent=`−${money(d.postTaxDeduction)}`;$("#payrollAssessableGross").textContent=money(d.assessableGross);el.basicPay.textContent=money(basicPay()); el.sleepPay.textContent=money(sleepPay()); el.overtimePay.textContent=money(overtimePay()); el.grossPay.textContent=money(grossPay()); el.taxAmount.textContent=`−${money(d.tax)}`;$("#niAmount").textContent=`−${money(d.ni)}`; el.pensionAmount.textContent=`−${money(d.pension)}`; el.loanAmount.textContent=`−${money(d.loan)}`;$("#postgraduateAmount").textContent=`−${money(d.postgraduate)}`;$("#employerPensionAmount").textContent=money(d.employerPension); el.takeHomePay.textContent=money(d.takeHome);
  const income=activeIncome(), bills=billsTotal(), remainder=income-bills, allocation=income>0?bills/income*100:0;
  el.projectionIncome.textContent=money(income); el.projectionBills.textContent=money(bills); el.projectionBillCount.textContent=`${state.bills.length} ${state.bills.length===1?"bill":"bills"}`; el.projectionRemainder.textContent=money(remainder); el.projectionRemainderCard.classList.toggle("negative",remainder<0); el.allocationPercent.textContent=`${Math.round(allocation)}%`; el.progressFill.style.width=`${Math.min(allocation,100)}%`; el.allocationBills.textContent=`${money(bills)} in bills`; el.allocationIncome.textContent=`of ${money(income)}`; el.allocationMessage.textContent=income===0?"Add income to see the monthly projection.":remainder<0?`Bills exceed projected income by ${money(Math.abs(remainder))}.`:`${money(remainder)} projected to remain after monthly bills.`;
  el.shortfallWarning.hidden = !(bills > income);
  el.shortfallMessage.textContent = remainder < 0
    ? `Your projected income does not cover your monthly bills. You are currently short by ${money(Math.abs(remainder))}.`
    : "";
}

// HTML attribute escaping is required for legacy IDs loaded from local storage.
// Names remain textContent, not HTML.
function safeAttribute(value){
 return String(value??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function makeBillRow(b) { const row=document.createElement("div"); row.className="bill-row"; row.innerHTML='<div><strong></strong><br><small></small></div><span></span><span class="status"></span><div class="bill-actions"></div>'; row.children[0].children[0].textContent=b.name; const linkedGoal=state.savingsGoals.find(g=>g.id===b.goalId);
  const frequency=b.repeat==="monthly"?"Monthly":"One-off";
  row.children[0].children[2].textContent=b.type==="savings"
    ? `${money(b.amount)} · Savings → ${linkedGoal?.name || "Goal removed"} · ${frequency}`
    : `${money(b.amount)} · ${frequency}`;
  if(b.type==="savings")row.classList.add("savings-bill"); row.children[1].textContent=`Due ${ordinal(b.dueDay)}`; row.children[2].textContent=b.paid?"Paid":isOverdue(b)?"Overdue":"Upcoming"; row.children[2].className=`status${b.paid?" paid":isOverdue(b)?" overdue":""}`; row.children[3].innerHTML=`<button data-edit-bill="${safeAttribute(b.id)}">Edit</button><button data-toggle-bill="${safeAttribute(b.id)}">${b.paid?"Mark unpaid":"Mark paid"}</button><button data-remove-bill="${safeAttribute(b.id)}">Remove</button>`; return row; }
function renderBills() { const total=billsTotal(), unpaid=unpaidBills().reduce((s,b)=>s+b.amount,0); el.totalBills.textContent=money(total); el.totalUnpaid.textContent=money(unpaid); el.totalPaid.textContent=money(total-unpaid); const filter=el.billFilter.value; const list=state.bills.filter((b)=>filter==="all"||(filter==="paid"?b.paid:!b.paid)); el.billList.replaceChildren(...list.sort((a,b)=>a.dueDay-b.dueDay).map(makeBillRow)); el.emptyBills.hidden=list.length>0; }

function monthsTo(date) { if(!date)return null; const [y,m]=date.split("-").map(Number), now=new Date(); return Math.max(0,(y-now.getFullYear())*12+(m-now.getMonth()-1)); }
function renderSavings() { const saved=state.savingsGoals.reduce((s,g)=>s+goalSaved(g),0), targets=state.savingsGoals.reduce((s,g)=>s+g.target,0); el.totalSaved.textContent=money(saved); el.totalSavingsTargets.textContent=money(targets); el.totalStillToSave.textContent=money(state.savingsGoals.reduce((s,g)=>s+Math.max(0,g.target-goalSaved(g)),0)); el.savingsList.replaceChildren(); state.savingsGoals.forEach((g)=>{ const actualSaved=goalSaved(g),pct=g.target?Math.min(100,actualSaved/g.target*100):0, months=monthsTo(g.targetDate), remaining=Math.max(0,g.target-goalSaved(g)); const card=document.createElement("article"); card.className="goal-card"; card.innerHTML=`<div class="card-heading"><div><h3></h3><small></small></div><strong>${Math.round(pct)}%</strong></div><div class="goal-progress"><div style="width:${pct}%"></div></div><p>${money(actualSaved)} saved of ${money(g.target)}</p><p>${remaining===0?"Goal reached ✓":months?`Suggested monthly contribution: ${money(remaining/months)}`:"Set a future target date"}</p><div class="goal-actions"><button data-add-goal="${safeAttribute(g.id)}">+ Add money</button><button data-edit-goal="${safeAttribute(g.id)}">Edit</button><button data-remove-goal="${safeAttribute(g.id)}">Remove</button></div><div class="contribution-panel" data-contribution-panel="${safeAttribute(g.id)}" hidden><label>Contribution amount</label><div class="contribution-row"><div class="money-input"><span>£</span><input type="number" min="0.01" step="0.01" placeholder="0.00" data-contribution-input="${safeAttribute(g.id)}"></div><button class="primary-button" type="button" data-save-contribution="${safeAttribute(g.id)}">Add</button></div><p class="field-error" data-contribution-error="${safeAttribute(g.id)}"></p></div>`; card.querySelector("h3").textContent=g.name; card.querySelector("small").textContent=g.targetDate?`Target ${g.targetDate}`:"No target date"; el.savingsList.append(card); }); el.emptySavings.hidden=state.savingsGoals.length>0; }
function renderAll(){renderIndividualShifts();renderDashboard();renderIncome();renderBills();renderSavings();}
function update(){save();renderAll();}

function formatBudgetMonth(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" })
    .format(new Date(year, month - 1, 1));
}

function previousMonthKey(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function nextMonthKey(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function fill(){ el.currentMonth.textContent=formatBudgetMonth(state.statusMonth); el.budgetMonthLabel.textContent=formatBudgetMonth(state.statusMonth); el.balance.value=state.currentBalance||""; el.incomePaydayDate.min=todayDateString(); el.incomePaydayDate.value=state.paydayDate; el.incomePaydayLabel.textContent=state.paydayDate ? new Intl.DateTimeFormat("en-GB", { day:"numeric", month:"long", year:"numeric" }).format(new Date(`${state.paydayDate}T12:00:00`)) : "Not set"; el.monthlyIncome.value=state.monthlyIncome||""; Object.keys(state.shift).forEach((k)=>el[k].value=state.shift[k]||""); el.applyDeductions.checked=state.deductions.enabled; $("#taxCode").value=state.deductions.taxCode;
 if(![...$("#taxCode").options].some(o=>o.value===state.deductions.taxCode))$("#taxCode").value="custom";
 $("#customTaxCode").hidden=$("#taxCode").value!=="custom";
 $("#customTaxCode").value=$("#taxCode").value==="custom"?state.deductions.taxCode:""; el.pensionRate.value=state.deductions.pensionRate; el.loanPlan.value=state.deductions.loanPlan;fillPayrollSettings(); $(`input[name="incomeMode"][value="${state.incomeMode}"]`).checked=true; }

el.pageButtons.forEach((b)=>b.addEventListener("click",()=>showPage(b.dataset.page)));
el.balance.addEventListener("input",(e)=>{state.currentBalance=number(e.target.value);update();}); el.incomePaydayDate.addEventListener("change", (event) => {
  const selectedDate = event.target.value;
  const minimumDate = todayDateString();

  el.incomePaydayError.textContent = "";
  event.target.removeAttribute("aria-invalid");

  if (!selectedDate || !event.target.validity.valid) {
    el.incomePaydayError.textContent = "Enter a valid payday.";
    event.target.setAttribute("aria-invalid", "true");
    event.target.value = state.paydayDate;
    return;
  }

  if (selectedDate < minimumDate) {
    el.incomePaydayError.textContent = "Payday cannot be in the past. Choose today or a future date.";
    event.target.setAttribute("aria-invalid", "true");
    event.target.value = state.paydayDate;
    return;
  }

  state.paydayDate = selectedDate;
  update();
  fill();
  showToast("Payday updated");
}); el.incomeModes.forEach((i)=>i.addEventListener("change",(e)=>{state.incomeMode=e.target.value;update();if(state.incomeMode==="individual")requestAnimationFrame(()=>$("#individualShiftFields").scrollIntoView({behavior:"smooth",block:"start"}));})); el.monthlyIncome.addEventListener("input",(e)=>{state.monthlyIncome=positive(e.target.value);update();}); Object.keys(state.shift).forEach((k)=>el[k].addEventListener("input",(e)=>{state.shift[k]=positive(e.target.value);update();})); el.applyDeductions.addEventListener("change",(e)=>{state.deductions.enabled=e.target.checked;update();}); $("#taxCode").addEventListener("change",event=>{
  const custom=event.target.value==="custom";
  $("#customTaxCode").hidden=!custom;
  if(!custom){state.deductions.taxCode=event.target.value;update();}
 });
 $("#customTaxCode").addEventListener("change",event=>{
  const code=event.target.value.toUpperCase().trim();
  if(/^\d{1,4}L$/.test(code)){state.deductions.taxCode=code;event.target.value=code;update();}
  else showToast("Enter a valid L tax code, for example 1119L");
 }); el.pensionRate.addEventListener("input",(e)=>{state.deductions.pensionRate=positive(e.target.value);update();}); el.loanPlan.addEventListener("change",(e)=>{state.deductions.loanPlan=e.target.value;update();});
el.previousMonth.addEventListener("click", () => {
  const previousKey = previousMonthKey(state.statusMonth);
  const previousLabel = formatBudgetMonth(previousKey);

  confirm(
    `Return to ${previousLabel}?`,
    "This changes the active NightBudget budget month. Current bill data will remain available, but this prototype does not store separate historical snapshots for each month.",
    () => {
      state.statusMonth = previousKey;
      update();
      fill();
      showToast(`${previousLabel} selected`);
    },
    "Continue"
  );
});

el.startNextMonth.addEventListener("click", () => {
  const nextKey = nextMonthKey(state.statusMonth);
  const nextLabel = formatBudgetMonth(nextKey);

  confirm(
    `Start ${nextLabel}?`,
    "Monthly recurring bills will reset to unpaid. One-off bills will not carry into the new month.",
    () => {
      state.bills = state.bills
        .filter((bill) => bill.repeat === "monthly")
        .map((bill) => ({ ...bill, paid: false, createdMonth: nextKey }));
      state.statusMonth = nextKey;
      update();
      fill();
      showToast(`${nextLabel} started`);
    },
    "Continue"
  );
});

function showBillForm(b=null){showPage("bills");editingBillId=b?.id||null;el.billFormCard.hidden=false;el.billFormCard.style.display="block";el.billFormTitle.textContent=b?"Edit bill":"Add bill";el.saveBillButton.textContent=b?"Update bill":"Save bill";el.billName.value=b?.name||"";el.billAmount.value=b?.amount||"";el.billDueDay.value=b?.dueDay||"";el.billRepeat.value=b?.repeat||"monthly";$("#billType").value=b?.type||"regular";populateBillGoals(b?.goalId);el.billPaid.checked=b?.paid||false;requestAnimationFrame(()=>{el.billFormCard.scrollIntoView({behavior:"smooth",block:"start"});});}
el.showBillForm.addEventListener("click",()=>showBillForm()); el.emptyAddBill.addEventListener("click",()=>showBillForm()); el.hideBillForm.addEventListener("click",()=>{el.billFormCard.hidden=true;el.billFormCard.style.display="none";}); el.billFilter.addEventListener("change",renderBills);
el.billForm.addEventListener("submit",(e)=>{e.preventDefault();const name=el.billName.value.trim(),amount=number(el.billAmount.value),day=parseInt(el.billDueDay.value);if(!name||amount<=0||!Number.isInteger(day)||day<1||day>31){el.billError.textContent="Enter a name, positive amount and due day from 1 to 31.";return;}const data={name,amount,dueDay:day,paid:el.billPaid.checked,repeat:el.billRepeat.value,createdMonth:state.statusMonth,type:$("#billType").value,goalId:$("#billType").value==="savings"?$("#billGoal").value:""};if(data.type==="savings"&&!data.goalId){el.billError.textContent="Create a savings goal first.";return;}if(editingBillId){const b=state.bills.find((x)=>x.id===editingBillId);if(b){Object.assign(b,data);syncSavingsTransfer(b);}}else {const b={id:newId(),...data};state.bills.push(b);syncSavingsTransfer(b);}el.billFormCard.hidden=true;el.billFormCard.style.display="none";editingBillId=null;el.billForm.reset();showToast("Bill saved");update();});
el.billList.addEventListener("click",(e)=>{const edit=e.target.closest("[data-edit-bill]"),toggle=e.target.closest("[data-toggle-bill]"),remove=e.target.closest("[data-remove-bill]");if(edit){showBillForm(state.bills.find((b)=>b.id===edit.dataset.editBill));}if(toggle){const b=state.bills.find((x)=>x.id===toggle.dataset.toggleBill);if(b){b.paid=!b.paid;syncSavingsTransfer(b);}update();}if(remove){const b=state.bills.find((x)=>x.id===remove.dataset.removeBill);if(b)confirm(`Remove ${b.name}?`,"This will remove the bill.",()=>{syncSavingsTransfer({...b,paid:false});state.bills=state.bills.filter((x)=>x.id!==b.id);update();});}});
function populateGoalYears(selectedYear = "") {
  const thisYear = new Date().getFullYear();
  el.goalTargetYear.replaceChildren();
  for (let year = thisYear; year <= thisYear + 30; year += 1) {
    const option = document.createElement("option");
    option.value = String(year);
    option.textContent = String(year);
    el.goalTargetYear.append(option);
  }
  el.goalTargetYear.value = selectedYear || String(thisYear + 1);
}

function showSavingsForm(g = null) {
  showPage("savings");
  editingGoalId = g?.id || null;
  el.savingsFormCard.hidden = false;el.savingsFormCard.style.display="block";
  el.savingsFormTitle.textContent = g ? "Edit savings goal" : "Add savings goal";
  el.saveGoalButton.textContent = g ? "Update goal" : "Save goal";
  el.goalName.value = g?.name || "";
  el.goalTarget.value = g?.target || "";
  el.goalSaved.value = g?.saved || "";
  const [year, month] = (g?.targetDate || "").split("-");
  populateGoalYears(year);
  el.goalTargetMonth.value = month || String(new Date().getMonth() + 1).padStart(2, "0");
  requestAnimationFrame(()=>el.savingsFormCard.scrollIntoView({behavior:"smooth",block:"start"}));
}
el.showSavingsForm.addEventListener("click",()=>showSavingsForm());el.emptyAddGoal.addEventListener("click",()=>showSavingsForm());el.hideSavingsForm.addEventListener("click",()=>{el.savingsFormCard.hidden=true;el.savingsFormCard.style.display="none";});el.savingsForm.addEventListener("submit",(e)=>{e.preventDefault();const name=el.goalName.value.trim(),target=number(el.goalTarget.value),saved=positive(el.goalSaved.value),targetDate=`${el.goalTargetYear.value}-${el.goalTargetMonth.value}`;el.savingsError.textContent="";if(!name||target<=0){el.savingsError.textContent="Enter a goal name and positive target amount.";return;}if(monthsTo(targetDate)===0){el.savingsError.textContent="Choose a target month after the current month.";return;}const data={name,target,saved,targetDate};if(editingGoalId){const g=state.savingsGoals.find((x)=>x.id===editingGoalId);if(g)Object.assign(g,data);}else state.savingsGoals.push({id:newId(),...data});editingGoalId=null;el.savingsFormCard.hidden=true;el.savingsFormCard.style.display="none";el.savingsForm.reset();showToast("Savings goal saved");update();});
el.savingsList.addEventListener("click", (event) => {
  const edit = event.target.closest("[data-edit-goal]");
  const add = event.target.closest("[data-add-goal]");
  const saveContribution = event.target.closest("[data-save-contribution]");
  const remove = event.target.closest("[data-remove-goal]");

  if (edit) showSavingsForm(state.savingsGoals.find((goal) => goal.id === edit.dataset.editGoal));

  if (add) {
    const panel = el.savingsList.querySelector(`[data-contribution-panel="${add.dataset.addGoal}"]`);
    if (panel) {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) panel.querySelector("input").focus();
    }
  }

  if (saveContribution) {
    const goalId = saveContribution.dataset.saveContribution;
    const goal = state.savingsGoals.find((item) => item.id === goalId);
    const input = [...el.savingsList.querySelectorAll('[data-contribution-input]')].find(node=>node.dataset.contributionInput===goalId);
    const error = [...el.savingsList.querySelectorAll('[data-contribution-error]')].find(node=>node.dataset.contributionError===goalId);
    const amount = number(input?.value);
    if (!goal || amount <= 0) {
      if (error) error.textContent = "Enter a contribution above £0.00.";
      return;
    }
    goal.saved = Math.round((goal.saved + amount) * 100) / 100;
    update();
    showToast(`${money(amount)} added to ${goal.name}`);
  }

  if (remove) {
    const goal = state.savingsGoals.find((item) => item.id === remove.dataset.removeGoal);
    if (goal) confirm(`Remove ${goal.name}?`, "This will remove the savings goal.", () => {
      state.savingsGoals = state.savingsGoals.filter((item) => item.id !== goal.id);
      update();
    });
  }
});
el.resetData.addEventListener("click", () => {
  confirm(
    "Reset all NightBudget data?",
    "This permanently removes your locally saved income, bills, balance, payday and savings goals.",
    () => {
      // Cloud deletion is handled by the account layer. Legacy data is not silently removed.
      // Signed-in resets are intercepted by the account layer before this handler.
      state = structuredClone(defaults);
      state.statusMonth = currentMonthKey();
      save();
      fill();
      renderAll();
      showPage("dashboard");
      showToast("NightBudget data reset");
    }
  );
});

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-focus-balance]")) {
    showPage("dashboard");
    el.balance.focus();
  }
});

el.confirmCancel.addEventListener("click",closeConfirm);el.confirmDelete.addEventListener("click",()=>{const action=confirmAction;closeConfirm();if(action)action();});

$("#individualSleepRate").addEventListener("change",()=>{$("#individualSleepRateCustom").hidden=$("#individualSleepRate").value!=="custom";});
$("#billType").addEventListener("change",()=>populateBillGoals());
$("#individualDate").value=state.statusMonth===currentMonthKey()?todayDateString():`${state.statusMonth}-01`;
$("#addIndividualShift").addEventListener('click',()=>{const date=$("#individualDate").value,hours=Number($("#individualHours").value),wage=Number($("#individualWage").value),sleep=Number($("#individualSleep").value),sleepRate=Number($("#individualSleepRate").value==="custom"?$("#individualSleepRateCustom").value:$("#individualSleepRate").value),extra=Number($("#individualExtra").value);if(!date||!date.startsWith(state.statusMonth)||!Number.isFinite(hours)||hours<=0||hours>48||!Number.isFinite(wage)||wage<=0||![sleep,sleepRate,extra].every(Number.isFinite)||sleep<0||!Number.isInteger(sleep)||sleepRate<0||extra<0){$("#individualError").textContent='Enter a date in the selected month, positive hours and hourly wage, and valid extra payments.';return;}$("#individualError").textContent='';state.individualShifts.push({id:newId(),date,hours,wage,sleep,sleepRate,extra});$("#individualHours").value='';$("#individualSleep").value="0";$("#individualExtra").value="0";update();showToast("Shift added");});

function fillPayrollSettings(){
 $("#payFrequencySetting").value=state.payFrequency||"monthly";
 const d=state.deductions;
 const fields={payrollNiCategory:d.niCategory,payrollPensionBasis:d.pensionBasis,payrollPensionRelief:d.pensionRelief,payrollEmployerRate:d.employerRate,payrollPeriod:d.periodNumber,payrollPreviousTaxable:d.previousTaxable,payrollPreviousTax:d.previousTax,payrollPreTaxAdjustment:(state.adjustmentsByMonth?.[state.statusMonth]?.preTaxAdjustment||0),payrollPostTaxDeduction:(state.adjustmentsByMonth?.[state.statusMonth]?.postTaxDeduction||0)};
 Object.entries(fields).forEach(([id,value])=>{const input=$("#"+id);if(input)input.value=value;});
 $("#payrollPostgraduate").checked=d.postgraduate;
 $("#payrollUseYtd").checked=d.useYtd;$("#payrollNonCumulative").checked=d.nonCumulative;$("#pensionPreset").value=d.pensionPreset;
}
$("#payrollNonCumulative").addEventListener("change",event=>{state.deductions.nonCumulative=event.target.checked;update();});
$("#pensionPreset").addEventListener("change",event=>{
 const d=state.deductions;
 d.pensionPreset=event.target.value;
 if(d.pensionPreset==="now"){
  d.pensionBasis="qualifying";d.pensionRelief="netPay";d.pensionRate=5;d.employerRate=3;
  el.pensionRate.value=5;fillPayrollSettings();
 }
 update();
});
$("#payFrequencySetting").addEventListener('change',event=>{
 state.payFrequency=PAY_PERIODS[event.target.value]?event.target.value:'monthly';
 update();
});
const payrollBindings={payrollNiCategory:'niCategory',payrollPensionBasis:'pensionBasis',payrollPensionRelief:'pensionRelief',payrollEmployerRate:'employerRate',payrollPostgraduate:'postgraduate',payrollUseYtd:'useYtd',payrollPeriod:'periodNumber',payrollPreviousTaxable:'previousTaxable',payrollPreviousTax:'previousTax',payrollPreTaxAdjustment:'preTaxAdjustment',payrollPostTaxDeduction:'postTaxDeduction'};
Object.entries(payrollBindings).forEach(([id,key])=>{
 const input=$("#"+id);
 input.addEventListener('change',()=>{
  if(key==='preTaxAdjustment'||key==='postTaxDeduction'){
    if(!state.adjustmentsByMonth)state.adjustmentsByMonth={};
    const record=state.adjustmentsByMonth[state.statusMonth] || {preTaxAdjustment:0,postTaxDeduction:0};
    record[key]=positive(input.value);
    state.adjustmentsByMonth[state.statusMonth]=record;
    update();return;
  }
  state.deductions[key]=input.type==='checkbox'?input.checked:input.type==='number'||id==='payrollPeriod'?positive(input.value):input.value;
  update();
 });
});

fill();renderAll();showPage(state.page);

window.addEventListener("error",event=>{const toast=document.querySelector("#toast");if(toast){toast.textContent="NightBudget error: "+event.message;toast.hidden=false;}});

// NightBudget v1.4: first-time setup and simple payroll navigation.
(function initializeGuidedSetup(){
  const wizard=document.getElementById('setupWizard');
  const steps=[...wizard.querySelectorAll('[data-setup-step]')];
  const titles=['How do you get paid?','Your usual shift','Your tax code','Your workplace pension','Student loan'];
  const next=document.getElementById('setupNext');
  const back=document.getElementById('setupBack');
  const error=document.getElementById('setupError');
  let step=0;
  const input=id=>document.getElementById(id);
  const positiveOrZero=(value,max=100000)=>{const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;};
  function draw(){
    steps.forEach((node,index)=>node.hidden=index!==step);
    input('setupProgress').textContent=`Step ${step+1} of ${steps.length}`;input('setupMeterFill').style.width=`${(step+1)/steps.length*100}%`;
    input('setupTitle').textContent=titles[step];
    next.textContent=step===steps.length-1?'Go to NightBudget':'Continue';
    back.hidden=step===0;
    error.textContent='';
    input('setupCustomTaxCode').hidden=input('setupTaxCode').value!=='custom';
  }
  input('setupTaxCode').addEventListener('change',()=>{
    input('setupCustomTaxCode').hidden=input('setupTaxCode').value!=='custom';
  });
  back.addEventListener('click',()=>{if(step>0){step--;draw();}});
  next.addEventListener('click',()=>{
    if(step===2&&input('setupTaxCode').value==='custom'&&!/^\d{1,4}L$/i.test(input('setupCustomTaxCode').value.trim())){
      error.textContent='Enter a tax code such as 1100L.';return;
    }
    if(step<steps.length-1){step++;draw();return;}
    const d=state.deductions;
    state.incomeMode=input('setupIncomeMode').value;
    state.payFrequency=PAY_PERIODS[input('setupPayFrequency').value]?input('setupPayFrequency').value:'monthly';
    const rate=positiveOrZero(input('setupHourlyRate').value,10000);
    const hours=positiveOrZero(input('setupHours').value,48);
    if(rate)state.shift.hourlyPay=rate;
    if(hours)state.shift.hoursPerShift=hours;
    d.taxCode=input('setupTaxCode').value==='custom'?input('setupCustomTaxCode').value.toUpperCase().trim():input('setupTaxCode').value;
    d.nonCumulative=input('setupMonthOne').checked;
    const pension=input('setupPension').value;
    d.pensionPreset=pension==='now'?'now':'custom';
    d.pensionBasis=pension==='none'?'none':'qualifying';
    d.pensionRelief='netPay';
    d.pensionRate=pension==='none'?0:positiveOrZero(input('setupPensionRate').value,100);
    d.employerRate=pension==='none'?0:3;
    d.loanPlan=input('setupLoan').value==='unsure'?'none':input('setupLoan').value;
    d.postgraduate=input('setupPostgraduate').checked;
    state.setupComplete=true;
    wizard.hidden=true;
    fill();update();showPage('income');
    showToast('Setup complete. Your income estimate is ready.');
  });
  // Returning users retain all their existing data and are not forced through setup.
  if(!state.setupComplete && accountMode!=='locked'){wizard.hidden=false;draw();}
  window.openNightBudgetSetup=()=>{if(!state.setupComplete){wizard.hidden=false;step=0;draw();}};
  // Existing [data-page] navigation also handles the Income settings shortcut.
})();
