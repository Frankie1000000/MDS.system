/* ============================================================
   METRO DRIVING SCHOOL — fieldwork.js
   Practical Fieldwork Registration — Application Logic
   All learner personal data is derived from window.MDS store.
   Learner info is auto-filled from MDS store. NITA section replaced with License Rules & Code of Conduct.
   ============================================================ */
"use strict";

/* ════════════════════════════════════════════════════════════
   STATIC DATA
════════════════════════════════════════════════════════════ */
const VEHICLES = [
  { code:"MDS-B",  label:"Class B — Motor Vehicle (Light)",       plates:["KDZ 001B","KCA 882B","KBX 554B"] },
  { code:"MDS-C",  label:"Class C — Motor Vehicle (Heavy)",       plates:["KDF 201C","KBQ 773C","KCR 490C"] },
  { code:"MDS-A",  label:"Class A — Motorcycle",                  plates:["KMCA 011","KMCB 022","KMCC 033"] },
  { code:"MDS-EB", label:"Class EB — Code 8 Learner",             plates:["KDH 310E","KBN 441E","KCG 567E"] },
  { code:"MDS-EC", label:"Class EC — Code 10 / 14 Heavy Vehicle", plates:["KDK 700G","KCP 811G","KBS 929G"] }
];

const ROAD_TYPES = [
  "Highway / Dual Carriageway",
  "Single Carriageway (A-Road)",
  "Urban Street / CBD",
  "Rural Road / Unpaved",
  "Industrial Access Road",
  "Roundabout Circuit",
  "Mountain / Steep Grade Road",
  "Residential Zone"
];

const DURATIONS = [
  "30 minutes","45 minutes","1 hour","1.5 hours","2 hours","3 hours","4 hours"
];

/* ════════════════════════════════════════════════════════════
   READ LEARNER FROM MDS STORE (set once on page load)
════════════════════════════════════════════════════════════ */
const LEARNER = (function () {
  var l = (window.MDS && MDS.getLearner) ? MDS.getLearner() : {};
  return {
    fullName : l.fullName  || l.name       || "",
    idNo     : l.idNo      || l.idPassport || "",
    regNo    : l.regNo     || "",
    contact  : l.contact   || l.contactNo  || "",
    email    : l.email     || "",
    course   : l.course    || l.drivingCode|| "",
    branch   : l.branch    || "",
    acadYear : l.acadYear  || (window.MDS ? MDS.currentAcadYear() : "")
  };
})();

/* ════════════════════════════════════════════════════════════
   APPLICATION STATE
════════════════════════════════════════════════════════════ */
const state = {
  fieldworkConfirmed : false,
  feePaid            : false,
  nitaPaid           : false,
  notifMethod        : "",
  feePayMethod       : "",
  nitaPayMethod      : "",
  regCode            : ""
};

/* ════════════════════════════════════════════════════════════
   INIT — runs after DOM ready
════════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", function () {
  buildTable();
  populateNitaReadOnlyFields();
  checkUnlocks();
});

/* ════════════════════════════════════════════════════════════
   LICENSE RULES SECTION — auto-fill read-only learner fields from MDS store
════════════════════════════════════════════════════════════ */
function populateNitaReadOnlyFields() {
  fillReadVal("nita-name",   LEARNER.fullName);
  fillReadVal("nita-id",     LEARNER.idNo);
  fillReadVal("nita-reg",    LEARNER.regNo);
  fillReadVal("nita-course", LEARNER.course);
  fillReadVal("nita-branch", LEARNER.branch);
  fillReadVal("nita-email",  LEARNER.email);
  fillReadVal("nita-phone",  LEARNER.contact);
  /* gender is the only field the learner enters themselves */
}

function fillReadVal(id, value) {
  var el = document.getElementById(id);
  if (!el) return;
  if (value) {
    el.textContent = value;
    el.classList.remove("empty");
  } else {
    el.textContent = "Not yet on record — complete your profile first";
    el.classList.add("empty");
  }
}

/* ════════════════════════════════════════════════════════════
   BUILD FIELDWORK TABLE
════════════════════════════════════════════════════════════ */
function buildTable() {
  var tbody  = document.getElementById("table-body");
  tbody.innerHTML = "";
  var rowNum = 0;

  VEHICLES.forEach(function (v) {
    /* Group header row */
    var gh = document.createElement("tr");
    gh.className = "group-hdr";
    gh.innerHTML = "<td colspan='10'>" + v.code + " &mdash; " + v.label + "</td>";
    tbody.appendChild(gh);

    /* Three plate rows per vehicle class */
    v.plates.forEach(function (plate, pi) {
      rowNum++;
      var rid = makeRid(v.code, pi);
      var tr  = document.createElement("tr");
      tr.id   = "row_" + rid;

      var durOpts = DURATIONS.map(function(d){
        return "<option value='" + d + "'>" + d + "</option>";
      }).join("");

      var roadOpts = ROAD_TYPES.map(function(r){
        return "<option value='" + esc(r) + "'>" + esc(r) + "</option>";
      }).join("");

      var cumOpts = [1,2,3,4,5,6,7,8,9,10].map(function(n){
        return "<option value='" + n + "'>" + n + "</option>";
      }).join("");

      tr.innerHTML =
        "<td style='color:var(--muted);font-size:11px;text-align:center'>" + rowNum + "</td>" +
        "<td style='font-family:\"IBM Plex Mono\",monospace;font-size:11px;color:var(--navy);font-weight:700'>" + v.code + "</td>" +
        "<td style='font-family:\"IBM Plex Mono\",monospace;font-size:12px;font-weight:600'>" + plate + "</td>" +

        "<td><select id='sess_" + rid + "' onchange='onRowChange(\"" + rid + "\")'>" +
          "<option value=''>— Session —</option>" +
          "<option value='morning'>🌅 Morning Session</option>" +
          "<option value='afternoon'>☀️ Afternoon Session</option>" +
        "</select></td>" +

        "<td><select id='dur_" + rid + "' onchange='onRowChange(\"" + rid + "\")'>" +
          "<option value=''>— Duration —</option>" + durOpts +
        "</select></td>" +

        "<td><select id='road_" + rid + "' onchange='onRowChange(\"" + rid + "\")'>" +
          "<option value=''>— Road Type —</option>" + roadOpts +
        "</select></td>" +

        "<td><input type='text' id='route_" + rid + "'" +
          " placeholder='Start — Stage A — Final'" +
          " title='Separate stages with hyphens'" +
          " oninput='onRowChange(\"" + rid + "\")' /></td>" +

        "<td style='text-align:center'>" +
          "<select id='cum_" + rid + "' style='width:62px;text-align:center' onchange='onRowChange(\"" + rid + "\")'>" +
            "<option value=''>—</option>" + cumOpts +
          "</select></td>" +

        "<td><input type='text' id='tutor_" + rid + "'" +
          " placeholder='Tutor name'" +
          " oninput='onRowChange(\"" + rid + "\")' /></td>" +

        "<td style='text-align:center' id='status_" + rid + "'></td>";

      tbody.appendChild(tr);
    });
  });
}

function makeRid(code, pi) {
  return code.replace(/[^A-Za-z0-9]/g, "_") + "_" + pi;
}

/* ════════════════════════════════════════════════════════════
   ROW CHANGE — live status badge
   Empty → nothing; any field filled → Pending;
   all fields filled + fee paid → Successful
════════════════════════════════════════════════════════════ */
function onRowChange(rid) {
  var sess  = val("sess_"  + rid);
  var dur   = val("dur_"   + rid);
  var road  = val("road_"  + rid);
  var route = val("route_" + rid).trim();
  var cum   = val("cum_"   + rid);
  var tutor = val("tutor_" + rid).trim();
  var el    = document.getElementById("status_" + rid);

  var anyFilled = sess || dur || road || route || cum || tutor;
  var allFilled = sess && dur && road && route && cum && tutor;

  if (!anyFilled) {
    el.innerHTML = "";                         /* still blank */
  } else if (!allFilled || !state.feePaid) {
    el.innerHTML = badgeHTML("pending");       /* something filled / not yet paid */
  } else {
    el.innerHTML = badgeHTML("success");       /* all filled + paid */
  }
}

function badgeHTML(type) {
  if (type === "pending") {
    return "<span class='badge badge-pending'><span class='dot dot-pending'></span>Pending</span>";
  }
  return "<span class='badge badge-success'><span class='dot dot-success'></span>Successful</span>";
}

/* After fee paid, refresh every row so badges update */
function refreshAllStatuses() {
  VEHICLES.forEach(function (v) {
    v.plates.forEach(function (plate, pi) {
      onRowChange(makeRid(v.code, pi));
    });
  });
}

/* ════════════════════════════════════════════════════════════
   CONFIRM FIELDWORK SELECTION
════════════════════════════════════════════════════════════ */
function confirmFieldwork() {
  var summary = [];

  VEHICLES.forEach(function (v) {
    v.plates.forEach(function (plate, pi) {
      var rid   = makeRid(v.code, pi);
      var sess  = val("sess_"  + rid);
      var dur   = val("dur_"   + rid);
      var road  = val("road_"  + rid);
      var route = val("route_" + rid).trim();
      var cum   = val("cum_"   + rid);
      var tutor = val("tutor_" + rid).trim();

      if (sess && dur && road && route && cum && tutor) {
        summary.push({
          vehicle : v.code,
          plate   : plate,
          session : sess === "morning" ? "Morning" : "Afternoon",
          dur, road, route, cum, tutor
        });
      }
    });
  });

  if (summary.length === 0) {
    showToast("⚠️  Please complete at least one full row (all columns) before confirming.");
    return;
  }

  state.fieldworkConfirmed = true;

  var badge = document.getElementById("step1-badge");
  if (badge) { badge.textContent = "Confirmed ✔"; badge.classList.add("confirmed"); }

  /* Populate the NITA summary box */
  var box = document.getElementById("summary-box");
  if (box) {
    box.innerHTML = summary.map(function (s, i) {
      return "<div style='margin-bottom:6px'>" +
        (i+1) + ". <strong>" + s.vehicle + " — " + s.plate + "</strong>" +
        " &nbsp;|&nbsp; " + s.session +
        " &nbsp;|&nbsp; " + s.dur +
        " &nbsp;|&nbsp; " + s.road +
        " &nbsp;|&nbsp; Route: " + esc(s.route) +
        " &nbsp;|&nbsp; &times;" + s.cum +
        " &nbsp;|&nbsp; Tutor: " + esc(s.tutor) +
        "</div>";
    }).join("");
  }

  /* Also record fieldwork fees payable in MDS store */
  if (window.MDS && !MDS.txnExists("FW-PAYABLE/" + MDS.todayISO())) {
    MDS.addTransaction({
      source : "fieldwork",
      txn    : "FW-PAYABLE/" + MDS.todayISO(),
      date   : MDS.todayISO(),
      desc   : "Fees Payable",
      dr     : 3500,
      cr     : 0,
      year   : LEARNER.acadYear,
      note   : "Fieldwork fee — " + summary.length + " vehicle(s)"
    });
  }

  advanceProgress(2);
  checkUnlocks();
  showToast("✔  Fieldwork confirmed — " + summary.length + " vehicle selection(s) saved.");
}

/* ════════════════════════════════════════════════════════════
   FIELDWORK FEE PAYMENT MODAL
════════════════════════════════════════════════════════════ */
function openFeeModal() {
  document.getElementById("fee-modal").classList.add("open");
}
function closeFeeModal() {
  document.getElementById("fee-modal").classList.remove("open");
}

function selectFeePay(method) {
  state.feePayMethod = method;
  toggleClass("fee-mpesa-opt", "selected", method === "mpesa");
  toggleClass("fee-bank-opt",  "selected", method === "bank");
  showEl("fee-mpesa-area", method === "mpesa");
  showEl("fee-bank-area",  method === "bank");
}

function payFee() {
  if (!state.feePayMethod) {
    setMsg("fee-status","Please select a payment method.","err"); return;
  }
  var ref = "";
  if (state.feePayMethod === "mpesa") {
    var no = document.getElementById("fee-mpesa-no").value.trim().replace(/\s/g,"");
    if (!no || !/^(07|01)\d{8}$/.test(no)) {
      setMsg("fee-status","Enter a valid Safaricom number (07XXXXXXXX).","err"); return;
    }
    ref = no;
    setMsg("fee-status","⏳ STK Push sent to " + no + ". Enter your M-Pesa PIN…","info");
  } else {
    ref = document.getElementById("fee-bank-ref").value.trim();
    if (!ref) { setMsg("fee-status","Enter your bank payment reference.","err"); return; }
    setMsg("fee-status","⏳ Verifying reference: " + ref + "…","info");
  }

  setBtn("btn-pay-fee", true, "Processing…");

  setTimeout(function () {
    state.feePaid = true;
    closeFeeModal();

    /* Record credit transaction in store */
    if (window.MDS) {
      MDS.recordPayment({
        method : state.feePayMethod,
        ref    : "FW-FEE-" + ref.replace(/\s/g,"").slice(-6),
        amount : 3500,
        note   : "Fieldwork fee — " + state.feePayMethod.toUpperCase() + " Ref: " + ref,
        year   : LEARNER.acadYear
      });
    }

    /* Show paid badge */
    document.getElementById("fee-ok-badge").classList.remove("hidden");

    /* Refresh all row statuses — fully filled rows now show Successful */
    refreshAllStatuses();

    advanceProgress(3);
    showToast("✅  Fieldwork fee of KES 3,500 received. Proceed to License Fee below.");
    checkUnlocks();
    setBtn("btn-pay-fee", false, "Pay Now");
  }, 3500);
}

/* ════════════════════════════════════════════════════════════
   License Fee PAYMENT
════════════════════════════════════════════════════════════ */
/* selectNitaPay removed — License Fee no longer required */


/* payNita removed — License Fee no longer required */


/* ════════════════════════════════════════════════════════════
   FINAL REGISTRATION
   Contact derived automatically from MDS store — no user input
════════════════════════════════════════════════════════════ */
function selectNotif(method) {
  state.notifMethod = method;
  toggleClass("notif-sms",   "sel", method === "sms");
  toggleClass("notif-email", "sel", method === "email");

  var contact = method === "sms" ? LEARNER.contact : LEARNER.email;
  var label   = method === "sms"
    ? "Confirmation code will be sent via SMS to:"
    : "Confirmation code will be sent via Email to:";

  var displayBox = document.getElementById("contact-display");
  var labelEl    = document.getElementById("contact-display-label");
  var valueEl    = document.getElementById("contact-display-value");

  labelEl.textContent  = label;
  valueEl.textContent  = contact || "(contact from your learner profile)";
  displayBox.style.display = "block";
}

function finalRegister() {
  if (!state.fieldworkConfirmed || !state.feePaid || !state.nitaPaid) {
    showToast("⚠️  Please complete all steps — confirm fieldwork, pay fee, and pay License Fee.");
    return;
  }
  if (!state.notifMethod) {
    setMsg("reg-status","Please select how to receive your confirmation code (SMS or Email).","err");
    return;
  }

  var contact = state.notifMethod === "sms" ? LEARNER.contact : LEARNER.email;
  var dest    = state.notifMethod === "sms"
    ? "SMS to <strong>" + (contact || "your registered number") + "</strong>"
    : "Email to <strong>" + (contact || "your registered email") + "</strong>";

  setBtn("btn-register", true, "Registering…");
  setMsg("reg-status","⏳ Processing your fieldwork registration…","info");

  setTimeout(function () {
    state.regCode = String(Math.floor(100000 + Math.random() * 900000));

    /* Save registration code to learner profile */
    if (window.MDS) MDS.saveLearner({ fieldworkRegCode: state.regCode });

    setMsg("reg-status",
      "✅ Fieldwork registration successful! Your confirmation code " +
      "<strong style='font-size:16px;letter-spacing:3px;font-family:IBM Plex Mono,monospace'>" +
        state.regCode +
      "</strong>" +
      " has been sent via " + dest + ".<br>" +
      "Please present this code at your <strong>first fieldwork session</strong>.",
      "ok"
    );

    showToast("🎓  Registered! Code " + state.regCode + " → " + state.notifMethod.toUpperCase());
    console.log("[MDS Fieldwork] Code:", state.regCode, "→", state.notifMethod, contact);

    /* All confirmed rows now show Successful */
    refreshAllStatuses();
    advanceProgress(5);
    document.getElementById("btn-register").textContent = "✔ Registered";
  }, 2500);
}

/* ════════════════════════════════════════════════════════════
   PROGRESS BAR
════════════════════════════════════════════════════════════ */
function advanceProgress(upToStep) {
  [1,2,3,4].forEach(function (s) {
    var dot  = document.getElementById("step" + s + "-dot");
    var lbl  = document.getElementById("step" + s + "-lbl");
    var line = document.getElementById("line"  + s);
    if (!dot) return;
    if (s < upToStep) {
      dot.className    = "step-dot done";
      dot.textContent  = "✔";
      lbl.className    = "step-label done";
      if (line) line.className = "step-line done";
    } else if (s === upToStep) {
      dot.className    = "step-dot active";
      lbl.className    = "step-label active";
    }
  });
}

/* ════════════════════════════════════════════════════════════
   UNLOCK GATE
════════════════════════════════════════════════════════════ */
function checkUnlocks() {
  var allDone = state.fieldworkConfirmed && state.feePaid && state.nitaPaid;
  var lock    = document.getElementById("final-lock-notice");
  var btn     = document.getElementById("btn-register");
  if (lock) lock.style.display = allDone ? "none"  : "block";
  if (btn)  btn.disabled       = !allDone;
}

/* Called when license agreement checkboxes change */
function checkNitaReady() {
  var r1     = document.getElementById("agree-rules");
  var r2     = document.getElementById("agree-conduct");
  var r3     = document.getElementById("agree-data");
  var notice = document.getElementById("nita-agree-notice");
  var allAgreed = !!(r1 && r2 && r3 && r1.checked && r2.checked && r3.checked);
  if (notice) notice.classList.toggle("hidden", !allAgreed);
  state.nitaPaid = allAgreed;
  checkUnlocks();
  if (allAgreed) {
    showToast("nita-toast",
      "<span>✅ <strong>License rules &amp; code of conduct accepted.</strong> Proceed to complete final registration.</span>"
    );
  }
}

/* ════════════════════════════════════════════════════════════
   DOM HELPERS
════════════════════════════════════════════════════════════ */
function val(id) {
  var el = document.getElementById(id);
  return el ? el.value : "";
}
function showEl(id, visible) {
  var el = document.getElementById(id);
  if (el) el.style.display = visible ? "block" : "none";
}
function toggleClass(id, cls, on) {
  var el = document.getElementById(id);
  if (el) el.classList.toggle(cls, on);
}
function setBtn(id, disabled, label) {
  var el = document.getElementById(id);
  if (!el) return;
  el.disabled    = disabled;
  el.textContent = label;
}
function setMsg(id, html, type) {
  var el = document.getElementById(id);
  if (!el) return;
  el.innerHTML  = html;
  el.className  = "status-msg " + type;
}
function esc(s) {
  return String(s)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

var _toastTimer = null;
function showToast(msg) {
  var t = document.getElementById("toast");
  if (!t) return;
  t.innerHTML = msg;
  t.classList.add("show");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 5000);
}

/* ════════════════════════════════════════════════════════════
   EXPOSE GLOBALS (called by inline onclick in HTML)
════════════════════════════════════════════════════════════ */
window.onRowChange      = onRowChange;
window.confirmFieldwork = confirmFieldwork;
window.openFeeModal     = openFeeModal;
window.closeFeeModal    = closeFeeModal;
window.selectFeePay     = selectFeePay;
window.payFee           = payFee;
window.selectNitaPay    = selectNitaPay;
window.payNita          = payNita;
window.selectNotif      = selectNotif;
window.finalRegister    = finalRegister;
window.checkNitaReady = checkNitaReady;