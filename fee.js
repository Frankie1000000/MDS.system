/* ====================================
   Online Fees Statement — fee.js
   Single unified statement table.
   All amounts start at 0.00 until payment is made.
   Descriptions: Exam Fee | Registration Fee | Fieldwork Fee | License Fee | Fee Payment
   ==================================== */
"use strict";

var _l = window.MDS ? MDS.getLearner() : {};
var FS = window.MDS ? MDS.getFeeStructure() : { courses:[], other:[] };

const LEARNER = {
  name    : _l.fullName || _l.name   || "—",
  reg     : _l.regNo   || "—",
  school  : "Metro Driving School",
  branch  : _l.branch  || "Metro Branch",
  initials: _l.initials|| "—",
  currency: "KES (Kenya Shillings)",
  acadYear: _l.acadYear || (window.MDS ? MDS.currentAcadYear() : "—"),
};

const COURSE_TOTAL = FS.courses.reduce(function(s,c){ return s+c.fee; }, 0);
const OTHER_TOTAL  = FS.other.reduce(function(s,c){ return s+c.fee; }, 0);
const GRAND_TOTAL  = COURSE_TOTAL + OTHER_TOTAL;

/* ── Description normaliser ── */
function descLabel(raw) {
  if (!raw) return "Fee Payment";
  var lo = String(raw).toLowerCase();
  if (lo.indexOf("exam")         !== -1) return "Exam Fee";
  if (lo.indexOf("registration") !== -1) return "Registration Fee";
  if (lo.indexOf("fieldwork")    !== -1) return "Fieldwork Fee";
  if (lo.indexOf("license")      !== -1 ||
      lo.indexOf("insurance")    !== -1 ||
      lo.indexOf("nita")         !== -1) return "License Fee";
  return "Fee Payment";
}

/* ── Desc-tag class ── */
function descClass(label) {
  switch(label) {
    case "Exam Fee":         return "payable";
    case "Registration Fee": return "payable";
    case "Fieldwork Fee":    return "payable";
    case "License Fee":      return "payable";
    default:                 return "payment";
  }
}

let activeYear = "all";
let activeDesc = "all";
let toastTimer = null;
let pmMethod   = "";

const $    = id => document.getElementById(id);
const fmt  = n  => Number(n||0).toLocaleString("en-KE",{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtD = s  => {
  var d = new Date(s+"T00:00:00");
  return d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}).toUpperCase();
};

/* ── INIT ── */
document.addEventListener("DOMContentLoaded", function() {
  populateLearner();
  buildFeeStructureTable();
  populateYearFilter();
  render();
  $("gen-date").textContent = new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"});
});

/* ── LEARNER ── */
function populateLearner() {
  $("school-name").textContent    = LEARNER.school;
  $("branch-name").textContent    = LEARNER.branch;
  $("learner-name").textContent   = LEARNER.name;
  $("learner-reg").textContent    = LEARNER.reg;
  $("learner-avatar").textContent = LEARNER.initials;
  $("acad-year").textContent      = LEARNER.acadYear;
  $("currency-lbl").textContent   = LEARNER.currency;
  $("acad-year-lbl").textContent  = LEARNER.acadYear;
}

/* ── FEE STRUCTURE TABLE ── */
function buildFeeStructureTable() {
  var tbody = $("fs-tbody");
  if (!tbody) return;
  tbody.innerHTML = "";
  var n = 1;

  /* Course modules */
  var g1 = document.createElement("tr");
  g1.className = "fs-group-row";
  g1.innerHTML = "<td colspan='5'>Course Modules (Exam Fees) — KES " + fmt(COURSE_TOTAL) + " total</td>";
  tbody.appendChild(g1);

  FS.courses.forEach(function(c) {
    var tr = document.createElement("tr");
    tr.innerHTML =
      "<td style='color:var(--text-3);font-size:11px;'>" + n++ + "</td>" +
      "<td class='fs-code'>" + c.code + "</td>" +
      "<td>" + c.title + "</td>" +
      "<td><span class='fs-cat course'>Exam Fee</span></td>" +
      "<td class='fs-fee'>" + fmt(c.fee) + "</td>";
    tbody.appendChild(tr);
  });

  var s1 = document.createElement("tr"); s1.className = "fs-subtotal";
  s1.innerHTML = "<td colspan='4' style='text-align:right;padding-right:14px;'>Course Modules Sub-Total</td><td class='fs-fee' style='font-size:13px;'>" + fmt(COURSE_TOTAL) + "</td>";
  tbody.appendChild(s1);

  /* Additional fees */
  var g2 = document.createElement("tr"); g2.className = "fs-group-row";
  g2.innerHTML = "<td colspan='5'>Additional Fees</td>";
  tbody.appendChild(g2);

  FS.other.forEach(function(c) {
    var label = c.category === "registration" ? "Registration Fee"
              : c.category === "fieldwork"    ? "Fieldwork Fee"
              : (c.category === "license" || c.category === "insurance") ? "License Fee"
              : "Fee Payment";
    var tr = document.createElement("tr");
    tr.innerHTML =
      "<td style='color:var(--text-3);font-size:11px;'>" + n++ + "</td>" +
      "<td class='fs-code'>" + c.code + "</td>" +
      "<td>" + c.title + "</td>" +
      "<td><span class='fs-cat other'>" + label + "</span></td>" +
      "<td class='fs-fee'>" + fmt(c.fee) + "</td>";
    tbody.appendChild(tr);
  });

  var s2 = document.createElement("tr"); s2.className = "fs-subtotal";
  s2.innerHTML = "<td colspan='4' style='text-align:right;padding-right:14px;'>Additional Fees Sub-Total</td><td class='fs-fee' style='font-size:13px;'>" + fmt(OTHER_TOTAL) + "</td>";
  tbody.appendChild(s2);

  var grand = document.createElement("tr"); grand.className = "fs-grand";
  grand.innerHTML = "<td colspan='4' style='text-align:right;padding-right:14px;letter-spacing:.03em;'>GRAND TOTAL (Full Programme)</td><td class='fs-fee' style='font-size:14px;'>" + fmt(GRAND_TOTAL) + "</td>";
  tbody.appendChild(grand);
}

/* ── YEAR FILTER ── */
function populateYearFilter() {
  var all = window.MDS ? MDS.getTransactions() : [];
  var yrs = Array.from(new Set(all.map(function(t){ return t.year; }).filter(Boolean))).sort();
  var sel = $("year-filter");
  if (!sel) return;
  while (sel.options.length > 1) sel.remove(1);
  if (!yrs.length) yrs = [LEARNER.acadYear];
  yrs.forEach(function(y) {
    var o = document.createElement("option");
    o.value = y; o.textContent = y; sel.appendChild(o);
  });
}

/* ════════════════════════════════════════════════════════════
   RENDER — single unified statement
   Shows ONLY payment credit rows (cr > 0).
   Debit column is always "—" (no payable rows shown).
   Amount Paid = cr column.
   Balance pill = total payable - total paid (starts at full programme cost).
════════════════════════════════════════════════════════════ */
function render() {
  var all      = window.MDS ? MDS.getTransactions() : [];
  var filtered = activeYear === "all" ? all : all.filter(function(r){ return r.year === activeYear; });

  /* Only show actual payment rows (credits) */
  var payRows = filtered.filter(function(r){ return (r.cr || 0) > 0; });

  /* Apply fee type filter */
  if (activeDesc !== "all") {
    var lf = activeDesc.toLowerCase();
    payRows = payRows.filter(function(r){
      return descLabel(r.desc || r.source || r.note || "").toLowerCase().indexOf(lf) !== -1;
    });
  }

  var tbody = $("table-body");
  var tfoot = $("table-foot");
  tbody.innerHTML = "";
  if (tfoot) tfoot.innerHTML = "";

  if (!payRows.length) {
    tbody.innerHTML =
      "<tr><td colspan='6' style='text-align:center;padding:28px;color:var(--text-3);font-style:italic;'>" +
      "No payments recorded yet. Use <strong>Pay Fee</strong> to record a payment." +
      "</td></tr>";
    /* Summary pills — show programme total as debit, 0.00 paid, full balance */
    updatePills(GRAND_TOTAL, 0);
    return;
  }

  /* Group by academic year */
  var groups = {};
  payRows.forEach(function(r) {
    var y = r.year || LEARNER.acadYear;
    if (!groups[y]) groups[y] = [];
    groups[y].push(r);
  });

  var grandCr = 0;

  Object.keys(groups).sort().forEach(function(year) {
    var yearRows = groups[year];

    var gtr = document.createElement("tr");
    gtr.className = "group-header";
    gtr.innerHTML = "<td colspan='6'>Academic Year : " + year + "</td>";
    tbody.appendChild(gtr);

    var yearCr = 0;
    var runPaid = 0;

    yearRows.forEach(function(r) {
      var cr      = r.cr || 0;
      yearCr  += cr;
      grandCr += cr;
      runPaid += cr;

      var label = descLabel(r.desc || r.source || r.note || "");
      var cls   = descClass(label);

      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td class='txn-cell'>"  + escHtml(r.txn || "—") + "</td>" +
        "<td class='date-cell'>" + fmtD(r.date) + "</td>" +
        "<td><span class='desc-tag " + cls + "'>" + label + "</span></td>" +
        "<td class='empty-cell'>—</td>" +
        "<td class='cr-val'>" + fmt(cr) + "</td>" +
        "<td class='bal-val ok'>" + fmt(runPaid) + "</td>";
      tbody.appendChild(tr);
    });

    /* Year totals row */
    var ytr = document.createElement("tr");
    ytr.style.cssText = "background:var(--foot-bg);border-top:1.5px solid var(--border-md);";
    ytr.innerHTML =
      "<td colspan='3' style='text-align:right;font-weight:600;font-size:12px;color:var(--accent-txt);padding:10px 14px;'>Year " + year + " Total Paid :</td>" +
      "<td class='empty-cell'>—</td>" +
      "<td class='cr-val' style='font-weight:700;'>" + fmt(yearCr) + "</td>" +
      "<td class='bal-val ok' style='font-weight:700;'>" + fmt(yearCr) + "</td>";
    tbody.appendChild(ytr);
  });

  /* Grand total footer (only if multiple years) */
  if (Object.keys(groups).length > 1 && tfoot) {
    tfoot.innerHTML =
      "<tr>" +
        "<td colspan='3' style='text-align:right;letter-spacing:.04em;'>Grand Total Paid :</td>" +
        "<td class='empty-cell'>—</td>" +
        "<td style='font-family:Tahoma,Verdana,Geneva,sans-serif;text-align:right;color:var(--cr-txt);font-weight:700;'>" + fmt(grandCr) + "</td>" +
        "<td style='font-family:Tahoma,Verdana,Geneva,sans-serif;text-align:right;font-weight:700;color:var(--bal-ok-txt);'>" + fmt(grandCr) + "</td>" +
      "</tr>";
  }

  /* Compute total paid across ALL transactions (not just filtered) */
  var allPaid = (window.MDS ? MDS.getTransactions() : [])
    .reduce(function(s,r){ return s + (r.cr||0); }, 0);
  updatePills(GRAND_TOTAL, allPaid);
}

/* ── SUMMARY PILLS ── */
function updatePills(totalPayable, totalPaid) {
  var bal = totalPayable - totalPaid;
  $("sum-debits").textContent  = "KES " + fmt(totalPayable);
  $("sum-credits").textContent = "KES " + fmt(totalPaid);
  $("sum-balance").textContent = "KES " + fmt(bal);
  var pb = $("pill-balance");
  if (pb) pb.classList.toggle("owed", bal > 0);
}

/* ── FILTERS ── */
function filterByYear() { activeYear = $("year-filter").value; render(); }
function filterByType() { activeDesc = $("type-filter").value; render(); }

/* ════════════════════════════════════════════════════════════
   PAY FEE MODAL
════════════════════════════════════════════════════════════ */
function openPayModal() {
  pmMethod = "";
  $("pm-mpesa-opt").classList.remove("selected");
  $("pm-bank-opt").classList.remove("selected");
  $("pm-mpesa-area").style.display = "none";
  $("pm-bank-area").style.display  = "none";
  $("pm-fee-type").value  = "";
  $("pm-amount").value    = "";
  $("pm-mpesa-no").value  = "";
  $("pm-bank-name").value = "";
  $("pm-bank-acct").value = "";
  setPMToast("","");
  $("pay-modal-overlay").classList.add("open");
}
function closePayModal()  { $("pay-modal-overlay").classList.remove("open"); }
function closePMOnBg(e)   { if (e.target === $("pay-modal-overlay")) closePayModal(); }

function selectPM(method) {
  pmMethod = method;
  $("pm-mpesa-opt").classList.toggle("selected", method === "mpesa");
  $("pm-bank-opt").classList.toggle("selected",  method === "bank");
  $("pm-mpesa-area").style.display = method === "mpesa" ? ""     : "none";
  $("pm-bank-area").style.display  = method === "bank"  ? "flex" : "none";
}

function setPMToast(type, msg) {
  var t = $("pm-toast");
  if (!msg) { t.className = "pm-toast"; t.textContent = ""; return; }
  t.className   = "pm-toast show " + type;
  t.textContent = msg;
}

function submitPayment() {
  var feeType = $("pm-fee-type").value;
  var amount  = parseFloat($("pm-amount").value);
  var today   = window.MDS ? MDS.todayISO() : new Date().toISOString().split("T")[0];
  var yr      = LEARNER.acadYear || (window.MDS ? MDS.currentAcadYear() : "");

  if (!feeType)               { setPMToast("err","Please select a Fee Type."); return; }
  if (!amount || amount <= 0) { setPMToast("err","Please enter a valid amount greater than 0."); return; }
  if (!pmMethod)              { setPMToast("err","Please select a payment method."); return; }

  var cleanLabel = feeType; /* already clean from the select options */
  var ref, note;

  if (pmMethod === "mpesa") {
    var mpesa = ($("pm-mpesa-no").value || "").trim().replace(/\s/g,"");
    if (!/^(07|01)\d{8}$/.test(mpesa)) {
      setPMToast("err","Enter a valid Safaricom number (07XXXXXXXX or 01XXXXXXXX)."); return;
    }
    ref  = "MPESA/" + mpesa + "/" + today.replace(/-/g,"");
    note = cleanLabel + " | M-Pesa from " + mpesa;
    setPMToast("info","⏳ STK Push sent to " + mpesa + ". Enter your M-Pesa PIN…");
  } else {
    var bname = ($("pm-bank-name").value || "").trim();
    var bacct = ($("pm-bank-acct").value || "").trim();
    if (!bname || !bacct) { setPMToast("err","Please enter bank name and account / reference number."); return; }
    ref  = "BANK/" + bacct.replace(/\s/g,"") + "/" + today.replace(/-/g,"");
    note = cleanLabel + " | Bank: " + bname + " Ref: " + bacct;
    setPMToast("info","⏳ Verifying bank reference…");
  }

  var submitBtn = document.querySelector(".pm-submit");
  if (submitBtn) submitBtn.disabled = true;

  setTimeout(function() {
    if (window.MDS && !MDS.txnExists(ref)) {
      MDS.addTransaction({
        source : "fee-portal",
        txn    : ref,
        date   : today,
        desc   : cleanLabel,
        dr     : 0,
        cr     : amount,
        year   : yr,
        note   : note
      });
    }
    setPMToast("ok","✔ Payment of KES " + fmt(amount) + " (" + cleanLabel + ") recorded.");
    if (submitBtn) submitBtn.disabled = false;
    populateYearFilter();
    render();
    setTimeout(function(){
      closePayModal();
      showToast("ok","Payment of KES " + fmt(amount) + " (" + cleanLabel + ") saved.");
    }, 1400);
  }, pmMethod === "mpesa" ? 3000 : 2000);
}

/* ── TOAST ── */
function showToast(type, msg) {
  var t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.className = "toast show " + (type === "ok" ? "ok-t" : "err-t");
  t.innerHTML =
    "<svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.5'>" +
    (type === "ok" ? "<polyline points='20 6 9 17 4 12'/>" : "<circle cx='12' cy='12' r='10'/><line x1='12' y1='8' x2='12' y2='12'/><line x1='12' y1='16' x2='12.01' y2='16'/>") +
    "</svg><span>" + msg + "</span>";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.className = "toast"; }, 4000);
}

function escHtml(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

/* Globals */
window.filterByYear  = filterByYear;
window.filterByType  = filterByType;
window.openPayModal  = openPayModal;
window.closePayModal = closePayModal;
window.closePMOnBg   = closePMOnBg;
window.selectPM      = selectPM;
window.submitPayment = submitPayment;