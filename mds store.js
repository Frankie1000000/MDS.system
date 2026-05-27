/* ============================================================
   METRO DRIVING SCHOOL — mds_store.js  (updated)
   Shared data layer. All pages read/write through window.MDS.
   ============================================================ */
(function (root) {
  "use strict";

  var KEYS = {
    LEARNER      : "mds_learner",
    TRANSACTIONS : "mds_transactions",
    TXN_SEQ      : "mds_txn_seq"
  };

  /* ── FEE STRUCTURE (single source of truth) ─────────────────
     Courses total : 15 000
     Registration  :  2 500
     Fieldwork     :  2 000
     License Fee:    500
     Grand total   : 20 000
  ──────────────────────────────────────────────────────────── */
  var FEE_STRUCTURE = {
    courses: [
      { code:"MDS 101", title:"Highway Code & Road Traffic Act",       fee:2000 },
      { code:"MDS 102", title:"Road Signs, Signals & Markings",         fee:1500 },
      { code:"MDS 103", title:"Defensive Driving Techniques",           fee:2000 },
      { code:"MDS 104", title:"Vehicle Controls & Instrumentation",     fee:1500 },
      { code:"MDS 105", title:"Practical Driving Skills — Level I",     fee:2000 },
      { code:"MDS 106", title:"Practical Driving Skills — Level II",    fee:2000 },
      { code:"MDS 107", title:"Emergency Procedures & First Aid",       fee:1500 },
      { code:"MDS 108", title:"Vehicle Maintenance & Basic Mechanics",  fee:1000 },
      { code:"MDS 109", title:"Night Driving & Adverse Conditions",     fee:1000 },
      { code:"MDS 110", title:"Licensing Exam Preparation & Drill",     fee: 500 }
    ],
    other: [
      { code:"REG-001", title:"Registration Fee",    fee:2500, category:"registration" },
      { code:"FLD-001", title:"Fieldwork Fee",        fee:2000, category:"fieldwork"    },
      { code:"INS-001", title:"License Fee",       fee: 500, category:"insurance"    }
    ]
  };

  function getFeeStructure() { return FEE_STRUCTURE; }

  /* ── Learner ─────────────────────────────────────────────── */
  function getLearner() {
    try { var r = localStorage.getItem(KEYS.LEARNER); return r ? JSON.parse(r) : {}; }
    catch(e) { return {}; }
  }

  function saveLearner(data) {
    var current = getLearner(), merged = {};
    Object.keys(current).forEach(function(k){ merged[k] = current[k]; });
    Object.keys(data).forEach(function(k){ merged[k] = data[k]; });

    var name = (merged.fullName || "").trim(), parts = name.split(/\s+/);
    if (parts.length >= 2)      merged.initials = (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
    else if (parts[0])          merged.initials = parts[0].slice(0,2).toUpperCase();

    if (merged.fullName   && !merged.name)        merged.name        = merged.fullName;
    if (merged.name       && !merged.fullName)    merged.fullName    = merged.name;
    if (merged.contact    && !merged.contactNo)   merged.contactNo   = merged.contact;
    if (merged.contactNo  && !merged.contact)     merged.contact     = merged.contactNo;
    if (merged.idNo       && !merged.idPassport)  merged.idPassport  = merged.idNo;
    if (merged.idPassport && !merged.idNo)        merged.idNo        = merged.idPassport;
    if (merged.course     && !merged.drivingCode) merged.drivingCode = merged.course;
    if (merged.drivingCode&& !merged.course)      merged.course      = merged.drivingCode;

    try { localStorage.setItem(KEYS.LEARNER, JSON.stringify(merged)); } catch(e) {}
    return merged;
  }

  /* ── Transactions ───────────────────────────────────────── */
  function getTransactions() {
    try { var r = localStorage.getItem(KEYS.TRANSACTIONS); return r ? JSON.parse(r) : []; }
    catch(e) { return []; }
  }
  function saveTransactions(arr) {
    try { localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(arr)); } catch(e) {}
  }
  function nextId() {
    var n = parseInt(localStorage.getItem(KEYS.TXN_SEQ) || "1", 10);
    localStorage.setItem(KEYS.TXN_SEQ, String(n+1));
    return n;
  }
  function addTransaction(obj) {
    var arr = getTransactions();
    obj.id = nextId();
    arr.push(obj);
    saveTransactions(arr);
    return obj;
  }
  function deleteTransaction(id) {
    saveTransactions(getTransactions().filter(function(t){ return t.id !== id; }));
  }
  function updateTransaction(id, patch) {
    saveTransactions(getTransactions().map(function(t){
      if (t.id !== id) return t;
      Object.keys(patch).forEach(function(k){ t[k] = patch[k]; });
      return t;
    }));
  }
  function txnExists(ref) {
    return getTransactions().some(function(t){ return t.txn === ref; });
  }

  /* ── Payment helper: total credits for a given txn reference prefix ── */
  function totalPaidFor(codeOrCategory) {
    return getTransactions()
      .filter(function(t){ return t.cr > 0 && t.note && t.note.indexOf(codeOrCategory) !== -1; })
      .reduce(function(s,t){ return s + (t.cr||0); }, 0);
  }

  /* ── Record a payment (creates debit + credit pair) ─────────
     If debit for this ref doesn't exist yet, creates it first.
  ──────────────────────────────────────────────────────────── */
  function recordPayment(opts) {
    /* opts: { method, ref, amount, note, year } */
    var today = todayISO();
    var crRef = "PAY/" + opts.ref + "/" + today.replace(/-/g,"");
    if (!txnExists(crRef)) {
      addTransaction({
        source : "payment",
        txn    : crRef,
        date   : today,
        desc   : "Fee Payment",
        dr     : 0,
        cr     : opts.amount,
        year   : opts.year || currentAcadYear(),
        note   : opts.note || opts.ref
      });
    }
  }

  /* ── Helpers ────────────────────────────────────────────── */
  function currentAcadYear() {
    var y = new Date().getFullYear(); return y + "/" + (y+1);
  }
  function todayISO() { return new Date().toISOString().split("T")[0]; }
  function clearAll() {
    [KEYS.LEARNER, KEYS.TRANSACTIONS, KEYS.TXN_SEQ].forEach(function(k){ localStorage.removeItem(k); });
  }

  root.MDS = {
    getFeeStructure   : getFeeStructure,
    getLearner        : getLearner,
    saveLearner       : saveLearner,
    getTransactions   : getTransactions,
    addTransaction    : addTransaction,
    deleteTransaction : deleteTransaction,
    updateTransaction : updateTransaction,
    txnExists         : txnExists,
    totalPaidFor      : totalPaidFor,
    recordPayment     : recordPayment,
    currentAcadYear   : currentAcadYear,
    todayISO          : todayISO,
    clearAll          : clearAll
  };

})(window);