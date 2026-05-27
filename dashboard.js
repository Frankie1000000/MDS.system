(function () {
  "use strict";

  /* ── 0. Auth guard — redirect to login if no session ──────── */
  var SESSION_KEY  = 'mds session';
  var STORAGE_KEY  = 'mds learners';

  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch(e) { return null; }
  }
  function getLearners() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch(e) { return {}; }
  }
  function saveLearners(obj) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  }

  var session = getSession();
  if (!session) {
    /* No session at all — send back to login */
    window.location.href = 'sindex.html';
    return; // stop executing
  }

  /* ── 1. Load learner from shared MDS store ─────────────────── */
  var learner = window.MDS ? MDS.getLearner() : {};

  /* Merge session data into learner object so fields populate
     even before MDS.getLearner() has all details */
  if (session) {
    learner.fullName = learner.fullName || session.fullname || '';
    learner.course   = learner.course   || session.course   || '';
    learner.idNo     = learner.idNo     || session.idno     || '';
    learner.contact  = learner.contact  || session.contact  || '';
    learner.email    = learner.email    || session.email    || '';
  }

  /* Also pull extra fields from the raw learners store (temp key holds idno/email/contact) */
  var allLearners = getLearners();
  var rawRecord   = allLearners[session.regnum] || {};
  learner.fullName = learner.fullName || rawRecord.fullname || '';
  learner.idNo     = learner.idNo     || rawRecord.idno     || '';
  learner.contact  = learner.contact  || rawRecord.contact  || '';
  learner.email    = learner.email    || rawRecord.email    || '';
  learner.course   = learner.course   || rawRecord.course   || '';

  function set(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = val || "—";
  }
  set("d-fullname", learner.fullName);
  set("d-idno",     learner.idNo);
  set("d-course",   learner.course);
  set("d-contact",  learner.contact);
  set("d-email",    learner.email);

  /* ── 2. Branch confirm ─────────────────────────────────────── */
  var branchSelect     = document.getElementById("branch-select");
  var btnConfirmBranch = document.getElementById("btn-confirm-branch");
  var paymentPanel     = document.getElementById("payment-panel");

  /* Pre-select saved branch if any */
  if (learner.branch && branchSelect) {
    branchSelect.value = learner.branch;
  }

  btnConfirmBranch.addEventListener("click", function () {
    var branch = branchSelect.value;
    if (!branch) { alert("Please select a branch first."); return; }

    /* Save branch to store */
    if (window.MDS) MDS.saveLearner({ branch: branch });

    paymentPanel.classList.remove("hidden");
    btnConfirmBranch.textContent = "Branch: " + branch + "  ✔";
    btnConfirmBranch.disabled = true;
    branchSelect.disabled = true;
    paymentPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  /* ── 3. Payment method toggle ──────────────────────────────── */
  var mpesaRow = document.getElementById("mpesa-row");
  var bankRow  = document.getElementById("bank-row");

  document.querySelectorAll("input[name='pay-method']").forEach(function (r) {
    r.addEventListener("change", function () {
      if (this.value === "mpesa") {
        mpesaRow.classList.remove("hidden");
        bankRow.classList.add("hidden");
      } else {
        mpesaRow.classList.add("hidden");
        bankRow.classList.remove("hidden");
      }
    });
  });

  /* ── 4. Pay button ─────────────────────────────────────────── */
  var btnPay    = document.getElementById("btn-pay");
  var payStatus = document.getElementById("pay-status");

  btnPay.addEventListener("click", function () {
    var method = document.querySelector("input[name='pay-method']:checked").value;

    if (method === "mpesa") {
      var mpesaNo = document.getElementById("mpesa-no").value.trim().replace(/\s/g, "");
      if (!mpesaNo || !/^(07|01)\d{8}$/.test(mpesaNo)) {
        showStatus(payStatus, "Please enter a valid Safaricom number (07XXXXXXXX).", "error");
        return;
      }
      showStatus(payStatus, "⏳  STK Push sent to " + mpesaNo + ". Enter your M-Pesa PIN…", "info");
      btnPay.disabled = true;
      btnPay.textContent = "Awaiting confirmation…";
      setTimeout(function () { onPaymentSuccess(method, mpesaNo); }, 4000);
    } else {
      var bankRef = document.getElementById("bank-ref").value.trim();
      if (!bankRef) {
        showStatus(payStatus, "Please enter your Bank Payment Reference.", "error");
        return;
      }
      showStatus(payStatus, "⏳  Verifying reference: " + bankRef + "…", "info");
      btnPay.disabled = true;
      btnPay.textContent = "Verifying…";
      setTimeout(function () { onPaymentSuccess(method, bankRef); }, 3000);
    }
  });

  /* ── 5. Payment success ────────────────────────────────────── */
  function onPaymentSuccess(method, ref) {
    showStatus(payStatus,
      "✔  Payment of KES 2,500 received successfully. Proceed to generate your Registration Number below.",
      "success");
    btnPay.textContent = "Payment Complete  ✔";

    var regnoFieldset = document.getElementById("regno-fieldset");
    var dbLock        = document.getElementById("db-lock");
    regnoFieldset.classList.remove("locked");
    dbLock.classList.add("hidden");
    document.getElementById("btn-gen-regno").disabled = false;
    regnoFieldset.scrollIntoView({ behavior: "smooth", block: "start" });

    /* ── Record the KES 2,500 reg fee in the shared fee store ── */
    if (window.MDS) {
      var today    = MDS.todayISO();
      var yr       = MDS.getLearner().acadYear || MDS.currentAcadYear();
      var txnRef   = "REG-FEE/" + today.replace(/-/g,"") + "-" + ref.replace(/\s/g,"").slice(-6);

      if (!MDS.txnExists(txnRef + "-DR")) {
        MDS.addTransaction({
          source : "registration",
          txn    : txnRef + "-DR",
          date   : today,
          desc   : "Fees Payable",
          dr     : 2500,
          cr     : 0,
          year   : yr,
          note   : "Registration fee — " + branchSelect.value
        });
      }
      if (!MDS.txnExists(txnRef + "-CR")) {
        MDS.addTransaction({
          source : "registration",
          txn    : txnRef + "-CR",
          date   : today,
          desc   : "Fee Payment",
          dr     : 0,
          cr     : 2500,
          year   : yr,
          note   : "Paid via " + method.toUpperCase() + " Ref: " + ref
        });
      }
    }
  }

  /* ── 6. Start with regno section locked ───────────────────── */
  document.getElementById("regno-fieldset").classList.add("locked");
  document.getElementById("btn-gen-regno").disabled = true;

  /* If reg no already exists in store, unlock and show it */
  if (learner.regNo) {
    var regnoFieldset2 = document.getElementById("regno-fieldset");
    var dbLock2        = document.getElementById("db-lock");
    regnoFieldset2.classList.remove("locked");
    dbLock2.classList.add("hidden");
    document.getElementById("btn-gen-regno").disabled = false;
    var regnoDisplay2 = document.getElementById("regno-display");
    var regnoValue2   = document.getElementById("regno-value");
    if (regnoDisplay2 && regnoValue2) {
      regnoValue2.textContent = learner.regNo;
      regnoDisplay2.classList.remove("hidden");
    }
  }

  /* ── 7. Generate Reg No ────────────────────────────────────── */
  var btnGen       = document.getElementById("btn-gen-regno");
  var regnoDisplay = document.getElementById("regno-display");
  var regnoValue   = document.getElementById("regno-value");
  var regnoStatus  = document.getElementById("regno-status");

  btnGen.addEventListener("click", function () {
    var recv = document.querySelector("input[name='recv-method']:checked").value;

    /* Re-use existing reg no or generate new */
    var currentLearner = window.MDS ? MDS.getLearner() : learner;
    var regNo = currentLearner.regNo;
    if (!regNo) {
      var year = new Date().getFullYear();
      var rnd  = String(Math.floor(100000 + Math.random() * 900000));
      regNo    = "MDS/" + year + "/" + rnd;
    }

    regnoValue.textContent = regNo;
    regnoDisplay.classList.remove("hidden");

    /* Save reg no to shared MDS store */
    if (window.MDS) MDS.saveLearner({ regNo: regNo });
    learner.regNo = regNo;

    /* ── Update the learners localStorage record with the final reg no ── */
    /* Find the learner record by temp key (session.regnum) and update it */
    var allLearners2 = getLearners();
    var tempKey      = session.regnum; // e.g. "TEMP-1716xxx"

    if (allLearners2[tempKey]) {
      var record       = allLearners2[tempKey];
      record.finalRegNo = regNo;
      record.pending    = false;

      /* Re-key the record under the final reg number so login works */
      allLearners2[regNo] = record;
      delete allLearners2[tempKey];
      saveLearners(allLearners2);
    }

    /* Update the session to use the real reg number */
    var updatedSession = {
      regnum   : regNo,
      fullname : session.fullname,
      course   : session.course,
      pending  : false
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));

    var dest = recv === "sms"
      ? "SMS to " + (learner.contact || "your Contact No.")
      : "Email to " + (learner.email || "your Email Address");

    showStatus(regnoStatus,
      "✔  Registration Number <strong>" + regNo + "</strong> has been sent via " + dest +
      ". Please keep it safe. Returning to login in a few seconds…",
      "success"
    );

    btnGen.textContent = "Registration Number Generated  ✔";
    btnGen.disabled = true;

    /* ── Redirect to login (sindex.html) after a short delay ── */
    /* Give the learner time to read/copy their reg number first */
    setTimeout(function () {
      alert(
        'Registration Complete!\n\n' +
        'Your Learner Registration Number is:\n' +
        regNo + '\n\n' +
        'Please save or write down this number — you will need it to log in.\n\n' +
        'You will now be taken to the login page.'
      );
      /* Clear the pending-registration session so login page shows the login form */
      sessionStorage.removeItem(SESSION_KEY);
      window.location.href = 'sindex.html';
    }, 4000);
  });

  /* ── 8. Copy button ────────────────────────────────────────── */
  document.getElementById("btn-copy").addEventListener("click", function () {
    var val = document.getElementById("regno-value").textContent;
    if (!val) return;
    navigator.clipboard.writeText(val).then(function () {
      var btn = document.getElementById("btn-copy");
      btn.textContent = "✔";
      setTimeout(function () { btn.innerHTML = "&#10697;"; }, 1500);
    });
  });

  /* ── Helper ─────────────────────────────────────────────────── */
  function showStatus(el, msg, type) {
    el.innerHTML = msg;
    el.className = "db-status " + type;
    el.classList.remove("hidden");
  }

})();