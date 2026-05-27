/* ===========================
   Metro Driving School
   Exam Registration — exam.js  (updated)
   =========================== */
"use strict";

/* ── LEARNER ─────────────────────────────────────────────────── */
var _stored = window.MDS ? MDS.getLearner() : {};
const LEARNER = {
  name    : _stored.fullName  || _stored.name  || "—",
  reg     : _stored.regNo     || "—",
  school  : "Metro Driving School",
  branch  : _stored.branch    || "Metro Branch",
  initials: _stored.initials  || "—",
};

/* ── COURSE CATALOGUE ────────────────────────────────────────── */
const COURSES = [
  { mod:"M01", code:"MDS 101", title:"Highway Code & Road Traffic Act",       fee:2000 },
  { mod:"M02", code:"MDS 102", title:"Road Signs, Signals & Markings",         fee:1500 },
  { mod:"M03", code:"MDS 103", title:"Defensive Driving Techniques",           fee:2000 },
  { mod:"M04", code:"MDS 104", title:"Vehicle Controls & Instrumentation",     fee:1500 },
  { mod:"M05", code:"MDS 105", title:"Practical Driving Skills — Level I",     fee:2000 },
  { mod:"M06", code:"MDS 106", title:"Practical Driving Skills — Level II",    fee:2000 },
  { mod:"M07", code:"MDS 107", title:"Emergency Procedures & First Aid",       fee:1500 },
  { mod:"M08", code:"MDS 108", title:"Vehicle Maintenance & Basic Mechanics",  fee:1000 },
  { mod:"M09", code:"MDS 109", title:"Night Driving & Adverse Conditions",     fee:1000 },
  { mod:"M10", code:"MDS 110", title:"Licensing Exam Preparation & Drill",     fee: 500 },
];

/* ── UTILS ───────────────────────────────────────────────────── */
const fmt    = n  => Number(n).toLocaleString("en-KE");
const fmtDec = n  => Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,",");
const $      = id => document.getElementById(id);

/* ════════════════════════════════════════════════════════════════
   PAYMENT HELPERS
   Each course stores its own payment under tag: exam_fee|MDS_101
   Registration fee (KES 2500) is seeded once on first load.
════════════════════════════════════════════════════════════════ */

/** Seed the initial KES 2,500 registration payment if not already recorded */
function seedRegistrationPayment() {
  if (!window.MDS) return;
  var REG_TXN = "REG/INITIAL/REGFEE";
  if (!MDS.txnExists(REG_TXN)) {
    MDS.addTransaction({
      source : "registration",
      txn    : REG_TXN,
      date   : MDS.todayISO(),
      desc   : "Registration Fee",
      dr     : 0,
      cr     : 2500,
      year   : MDS.currentAcadYear(),
      note   : "exam_fee|REG001 | Initial registration fee paid during reg-no generation"
    });
  }
}

/** Total exam-fee credits paid for a specific course code  e.g. "MDS 101" */
function getPaidForCourse(code) {
  if (!window.MDS) return 0;
  var tag = "exam_fee|" + code.replace(/\s/g,"_");
  return MDS.getTransactions()
    .filter(function(t){ return t.cr > 0 && t.note && t.note.indexOf(tag) !== -1; })
    .reduce(function(s,t){ return s+(t.cr||0); }, 0);
}

/** Is this course fully paid? */
function isCourseCleared(code, fee) {
  return getPaidForCourse(code) >= fee;
}

/** Total exam fees paid across all courses */
function getTotalExamPaid() {
  if (!window.MDS) return 0;
  return MDS.getTransactions()
    .filter(function(t){ return t.cr > 0 && t.note && t.note.indexOf("exam_fee|") !== -1; })
    .reduce(function(s,t){ return s+(t.cr||0); }, 0);
}

/** Outstanding balance for the currently selected courses */
function getSelectionBalance() {
  return selectedCourses().reduce(function(s,c){
    var owed = Math.max(c.fee - getPaidForCourse(c.code), 0);
    return s + owed;
  }, 0);
}

/* ── STATE ───────────────────────────────────────────────────── */
const state = {
  selected       : {},   // mod → true/false
  confirmed      : false,
  regShown       : false,
  pendingPayCourse: null // course being paid right now (null = pay all balance)
};

/* ── POPULATE LEARNER INFO ───────────────────────────────────── */
function populateLearner() {
  $("school-name").textContent    = LEARNER.school;
  $("branch-name").textContent    = LEARNER.branch;
  $("learner-name").textContent   = LEARNER.name;
  $("learner-avatar").textContent = LEARNER.initials;
  var regEl = $("learner-reg");
  if (LEARNER.reg && LEARNER.reg !== "—") {
    regEl.textContent = LEARNER.reg; regEl.classList.remove("empty"); state.regShown = true;
  } else { regEl.textContent = "—"; regEl.classList.add("empty"); }
}

function revealRegNo() {
  if (!state.regShown) {
    $("learner-reg").textContent = LEARNER.reg;
    $("learner-reg").classList.remove("empty");
    state.regShown = true;
  }
}

/* ── BUILD TABLE ─────────────────────────────────────────────── */
function buildTable() {
  var tbody = $("table-body");
  tbody.innerHTML = "";
  COURSES.forEach(function(c) {
    var tr = document.createElement("tr");
    tr.id = "row-" + c.mod;
    tr.innerHTML =
      '<td><button class="sel-btn" id="btn-' + c.mod + '" onclick="toggleSelect(\'' + c.mod + '\')" aria-pressed="false">Select</button></td>' +
      '<td class="code-cell">' + c.code + '</td>' +
      '<td>' + c.title + '</td>' +
      '<td class="fee-cell">' + fmt(c.fee) + '</td>' +
      '<td><span class="badge empty" id="badge-' + c.mod + '"><span class="badge-dot"></span><span id="badge-txt-' + c.mod + '">—</span></span></td>' +
      '<td><select class="exam-select" id="exam-' + c.mod + '"><option value="">— select —</option><option value="online">Online</option><option value="physical">Physical</option></select></td>' +
      '<td><input class="tutor-input" type="text" id="tutor-' + c.mod + '" placeholder="Tutor name…" maxlength="60" /></td>';
    tbody.appendChild(tr);
  });
}

/* ── SELECT / DESELECT ───────────────────────────────────────── */
function toggleSelect(mod) {
  state.selected[mod] = !state.selected[mod];
  state.confirmed = false;
  refreshRow(mod); refreshStats(); resetFeeSection(); updateRegisterBtn(); updatePayBtn();
}
function refreshRow(mod) {
  var on  = !!state.selected[mod];
  var btn = $("btn-" + mod), row = $("row-" + mod);
  btn.textContent = on ? "✓ Selected" : "Select";
  btn.classList.toggle("selected", on);
  btn.setAttribute("aria-pressed", String(on));
  row.classList.toggle("row-selected", on);
}
function selectAll() {
  COURSES.forEach(function(c){ state.selected[c.mod] = true; });
  COURSES.forEach(function(c){ refreshRow(c.mod); });
  state.confirmed = false; refreshStats(); resetFeeSection(); updateRegisterBtn(); updatePayBtn();
}
function clearAll() {
  COURSES.forEach(function(c){ state.selected[c.mod] = false; });
  COURSES.forEach(function(c){ refreshRow(c.mod); });
  state.confirmed = false; refreshStats(); resetFeeSection(); updateRegisterBtn(); updatePayBtn();
}

/* ── STATS ───────────────────────────────────────────────────── */
function selectedCourses() { return COURSES.filter(function(c){ return state.selected[c.mod]; }); }
function refreshStats() {
  var sel = selectedCourses(), cleared = 0, pend = 0;
  sel.forEach(function(c){
    if (isCourseCleared(c.code, c.fee)) cleared++; else pend++;
  });
  $("stat-selected").textContent     = sel.length;
  $("stat-cleared").textContent      = cleared;
  $("stat-pending-stat").textContent = pend;
}

/* ── RESET FEE SECTION ───────────────────────────────────────── */
function resetFeeSection() {
  $("fee-stmt-rows").innerHTML =
    '<div class="fee-stmt-empty">No courses confirmed yet. Select courses and click <em>Confirm Selected Courses</em>.</div>';
  $("fee-total-selected").textContent = "KES 0";
  $("fee-total-paid").textContent     = "KES 0";
  $("balance-amount").textContent     = "KES 0.00";
  $("balance-tag").textContent        = "—";
  $("fee-balance-box").classList.remove("ok","pend");
  COURSES.forEach(function(c){
    var b = $("badge-" + c.mod), t = $("badge-txt-" + c.mod);
    if (b) { b.className = "badge empty"; t.textContent = "—"; }
  });
}

/* ── UPDATE BUTTONS ──────────────────────────────────────────── */
function updateRegisterBtn() {
  var sel  = selectedCourses();
  var btn  = $("register-btn");
  var note = $("lock-notice");
  if (!state.confirmed || sel.length === 0) { btn.disabled = true; note.classList.add("show"); return; }
  /* ALL selected courses must be individually paid */
  var allClear = sel.every(function(c){ return isCourseCleared(c.code, c.fee); });
  btn.disabled = !allClear;
  note.classList.toggle("show", !allClear);
}

function updatePayBtn() {
  var pb  = $("btn-make-payment");
  if (!pb) return;
  var bal = getSelectionBalance();
  var confirmed = state.confirmed && selectedCourses().length > 0;
  pb.style.display = (confirmed && bal > 0) ? "inline-flex" : "none";
}

/* ── CONFIRM SELECTED COURSES ────────────────────────────────── */
function confirmSelected() {
  var sel = selectedCourses();
  if (sel.length === 0) {
    showToast("err", iconErr() + "<span>Please select at least one course first.</span>"); return;
  }
  revealRegNo();

  var totalFee  = sel.reduce(function(s,c){ return s + c.fee; }, 0);
  var totalPaid = sel.reduce(function(s,c){ return s + Math.min(getPaidForCourse(c.code), c.fee); }, 0);
  var totalBal  = Math.max(totalFee - totalPaid, 0);

  /* Build per-course rows — each shows its own paid / balance */
  var rowsHtml = sel.map(function(c) {
    var paid    = Math.min(getPaidForCourse(c.code), c.fee);
    var bal     = Math.max(c.fee - paid, 0);
    var cleared = bal <= 0;
    return '<div class="fee-stmt-row">' +
      '<span class="row-title">' + c.code + ' — ' + c.title + '</span>' +
      '<span class="row-paid">Paid: KES ' + fmt(paid) + '</span>' +
      '<span class="row-bal">' + (cleared
        ? '✔ Cleared'
        : 'Bal: KES ' + fmt(bal) +
          ' <button class="pay-course-btn" onclick="openPayModal(\'' + c.mod + '\')" title="Pay for this course">Pay</button>'
      ) + '</span>' +
    '</div>';
  }).join("");

  $("fee-stmt-rows").innerHTML        = rowsHtml;
  $("fee-total-selected").textContent = "KES " + fmt(totalFee);
  $("fee-total-paid").textContent     = "KES " + fmt(totalPaid);
  $("balance-amount").textContent     = "KES " + fmtDec(totalBal);

  var box = $("fee-balance-box");
  if (totalBal <= 0) { $("balance-tag").textContent = "Cleared";         box.className = "fee-balance-box ok"; }
  else               { $("balance-tag").textContent = "Balance Pending"; box.className = "fee-balance-box pend"; }

  sel.forEach(function(c) {
    var cleared = isCourseCleared(c.code, c.fee);
    $("badge-" + c.mod).className      = "badge " + (cleared ? "success" : "pending");
    $("badge-txt-" + c.mod).textContent = cleared ? "Successful" : "Pending";
  });

  state.confirmed = true;
  updateRegisterBtn();
  updatePayBtn();
  refreshStats();
}

/* ── MAKE PAYMENT MODAL ──────────────────────────────────────── */
/**
 * openPayModal(mod) — if mod given, pre-selects that course.
 *                      If null / undefined, user can choose from a dropdown.
 */
function openPayModal(mod) {
  state.pendingPayCourse = mod || null;

  /* Build course dropdown */
  var ddHtml = '<option value="">— Pay outstanding balance for all selected —</option>';
  selectedCourses().forEach(function(c) {
    var bal = Math.max(c.fee - getPaidForCourse(c.code), 0);
    if (bal > 0) {
      ddHtml += '<option value="' + c.mod + '" ' + (mod === c.mod ? "selected":"") + '>' +
        c.code + " — " + c.title + " (Bal: KES " + fmt(bal) + ")" +
      '</option>';
    }
  });

  var dd = $("pay-course-select");
  if (dd) {
    dd.innerHTML = ddHtml;
    dd.onchange  = function() { refreshPayAmount(); };
  }

  refreshPayAmount();
  $("pay-mpesa-no").value   = "";
  $("pay-bank-name").value  = "";
  $("pay-bank-acct").value  = "";
  togglePayMethod();
  $("pay-modal-overlay").classList.add("open");
  $("pay-toast").className = "pay-toast";
}

function refreshPayAmount() {
  var dd  = $("pay-course-select");
  var mod = dd ? dd.value : (state.pendingPayCourse || "");
  var bal;
  if (mod) {
    var course = COURSES.find(function(c){ return c.mod === mod; });
    bal = course ? Math.max(course.fee - getPaidForCourse(course.code), 0) : 0;
  } else {
    bal = getSelectionBalance();
  }
  $("pay-amount").value = bal > 0 ? bal : "";
}

function closePayModal()       { $("pay-modal-overlay").classList.remove("open"); }
function closePayModalOnBg(e)  { if (e.target === $("pay-modal-overlay")) closePayModal(); }

function togglePayMethod() {
  var method = document.querySelector("input[name='pay-method-m']:checked").value;
  $("pay-mpesa-row").style.display = method === "mpesa" ? "" : "none";
  $("pay-bank-row").style.display  = method === "bank"  ? "" : "none";
}

function submitPayment() {
  var dd     = $("pay-course-select");
  var mod    = dd ? dd.value : (state.pendingPayCourse || "");
  var method = document.querySelector("input[name='pay-method-m']:checked").value;
  var amount = parseFloat($("pay-amount").value);
  var yr     = window.MDS ? MDS.currentAcadYear() : (new Date().getFullYear() + "/" + (new Date().getFullYear()+1));
  var today  = window.MDS ? MDS.todayISO()        : new Date().toISOString().split("T")[0];

  if (!amount || amount <= 0) {
    setPayToast("err","Please enter a valid payment amount."); return;
  }

  /* Validate amount vs balance */
  var maxBal;
  if (mod) {
    var course = COURSES.find(function(c){ return c.mod === mod; });
    maxBal = course ? Math.max(course.fee - getPaidForCourse(course.code), 0) : 0;
  } else {
    maxBal = getSelectionBalance();
  }
  if (amount > maxBal + 0.01) {
    setPayToast("err","Amount exceeds outstanding balance of KES " + fmtDec(maxBal) + "."); return;
  }

  var ref, note, tag;
  if (mod) {
    var c2 = COURSES.find(function(c){ return c.mod === mod; });
    tag  = "exam_fee|" + c2.code.replace(/\s/g,"_");
    note = tag + " | " + c2.title;
  } else {
    /* Paying across all — distribute to each unpaid course in order */
    tag  = "exam_fee|MULTI";
    note = "exam_fee|MULTI | Bulk exam fee payment";
  }

  if (method === "mpesa") {
    var mpesa = ($("pay-mpesa-no").value || "").trim().replace(/\s/g,"");
    if (!/^(07|01)\d{8}$/.test(mpesa)) {
      setPayToast("err","Enter a valid Safaricom number (07XXXXXXXX or 01XXXXXXXX)."); return;
    }
    ref  = "MPESA/" + mpesa + "/" + today.replace(/-/g,"");
    note += " | M-Pesa: " + mpesa;
  } else {
    var bname = ($("pay-bank-name").value || "").trim();
    var bacct = ($("pay-bank-acct").value || "").trim();
    if (!bname || !bacct) {
      setPayToast("err","Please enter bank name and account number."); return;
    }
    ref  = "BANK/" + bacct + "/" + today.replace(/-/g,"");
    note += " | Bank: " + bname + " Acct: " + bacct;
  }

  setPayToast("info", method === "mpesa"
    ? "⏳ STK Push sent. Enter your M-Pesa PIN…"
    : "⏳ Verifying bank reference…");

  setTimeout(function() {
    if (window.MDS) {
      /* For multi-payment distribute across unpaid courses */
      if (!mod) {
        var remaining = amount;
        selectedCourses().forEach(function(c) {
          if (remaining <= 0) return;
          var owed = Math.max(c.fee - getPaidForCourse(c.code), 0);
          if (owed <= 0) return;
          var paying = Math.min(owed, remaining);
          remaining -= paying;
          var t2   = "exam_fee|" + c.code.replace(/\s/g,"_");
          var ref2 = ref + "_" + c.code.replace(/\s/g,"");
          MDS.addTransaction({
            source:"exam-payment", txn:ref2, date:today,
            desc:"Exam Fee", dr:0, cr:paying, year:yr,
            note: t2 + " | " + c.title + (method==="mpesa" ? " | M-Pesa: " + $("pay-mpesa-no").value.trim() : " | Bank")
          });
        });
      } else {
        MDS.addTransaction({
          source:"exam-payment", txn:ref, date:today,
          desc:"Exam Fee", dr:0, cr:amount, year:yr, note:note
        });
      }
    }

    setPayToast("ok","✔ Payment of KES " + fmtDec(amount) + " recorded successfully.");
    setTimeout(function() {
      closePayModal();
      confirmSelected();       /* refresh badges + statement */
      showToast("ok",
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' +
        "<span>Payment of <strong>KES " + fmtDec(amount) + "</strong> recorded. Statement updated.</span>"
      );
    }, 1200);
  }, method === "mpesa" ? 3000 : 2000);
}

function setPayToast(type, msg) {
  var t = $("pay-toast");
  if (!t) return;
  t.className  = "pay-toast show " + (type === "ok" ? "ok-t" : type === "info" ? "info-t" : "err-t");
  t.textContent = msg;
}

/* ── REGISTER ────────────────────────────────────────────────── */
function registerCourses() {
  var sel = selectedCourses();
  if (sel.length === 0 || !state.confirmed) {
    showToast("err", iconErr() + "<span>Confirm courses first.</span>"); return;
  }

  /* Each course must be individually paid */
  var unpaid = sel.filter(function(c){ return !isCourseCleared(c.code, c.fee); });
  if (unpaid.length) {
    showToast("err", iconErr() +
      "<span>Payment pending for: <strong>" +
      unpaid.map(function(c){ return c.code; }).join(", ") +
      "</strong>. Clear exam fee for each course before registering.</span>"
    );
    return;
  }

  var missingExam = sel.filter(function(c){ return !($("exam-" + c.mod) && $("exam-" + c.mod).value); });
  if (missingExam.length) {
    showToast("err", iconErr() + "<span>Select exam type for: " +
      missingExam.map(function(c){ return c.code; }).join(", ") + "</span>");
    return;
  }

  var today = window.MDS ? MDS.todayISO() : new Date().toISOString().split("T")[0];
  var yr    = window.MDS ? MDS.currentAcadYear() : "";

  if (window.MDS) {
    sel.forEach(function(c) {
      var txnRef = "EXAMREG/" + c.code.replace(/\s/g,"") + "/" + today.replace(/-/g,"");
      if (!MDS.txnExists(txnRef)) {
        MDS.addTransaction({
          source:"exam-reg", txn:txnRef, date:today, desc:"Exam Fee",
          dr:0, cr:0, year:yr,
          note: c.code + " — " + c.title +
                " | Exam: " + $("exam-"+c.mod).value +
                " | Tutor: " + (($("tutor-"+c.mod).value||"").trim() || "—")
        });
      }
    });
  }

  showToast("ok",
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' +
    "<span><strong>" + sel.length + " course(s) registered</strong> for " + LEARNER.name + ". A confirmation has been sent.</span>"
  );
  $("register-btn").textContent = "Registered ✔";
  $("register-btn").disabled    = true;
}

function goBack() { history.back(); }
function iconErr() {
  return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
}

var _toastTimer;
function showToast(type, html) {
  var t = $("toast");
  t.className = "toast show " + (type === "ok" ? "ok-t" : "err-t");
  t.innerHTML = html;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function(){ t.className = "toast"; t.innerHTML = ""; }, 7000);
}

/* ── INIT ────────────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", function() {
  seedRegistrationPayment();   /* seed KES 2,500 reg credit on first load */
  populateLearner();
  buildTable();
  refreshStats();
  updateRegisterBtn();
  updatePayBtn();
});

/* Globals */
window.toggleSelect      = toggleSelect;
window.selectAll         = selectAll;
window.clearAll          = clearAll;
window.confirmSelected   = confirmSelected;
window.registerCourses   = registerCourses;
window.openPayModal      = openPayModal;
window.closePayModal     = closePayModal;
window.closePayModalOnBg = closePayModalOnBg;
window.togglePayMethod   = togglePayMethod;
window.submitPayment     = submitPayment;
window.goBack            = goBack;