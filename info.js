/* ============================================================
   METRO DRIVING SCHOOL — info.js
   All learner data read/written through MDS shared store.
   ============================================================ */
(function () {
  "use strict";

  /* ── 1. Load learner from MDS store ───────────────────────── */
  var learner = window.MDS ? MDS.getLearner() : {};

  /* Fallback defaults so page always shows something */
  if (!learner.fullName) learner.fullName = "—";
  if (!learner.idNo)     learner.idNo     = "—";
  if (!learner.course)   learner.course   = "—";
  if (!learner.contact)  learner.contact  = "—";
  if (!learner.email)    learner.email    = "—";
  if (!learner.branch)   learner.branch   = "—";
  if (!learner.regNo)    learner.regNo    = "—";

  var nameParts = (learner.fullName || "").trim().split(/\s+/);
  var firstName = nameParts[0] || "—";
  var lastName  = nameParts.slice(1).join(" ") || "—";

  function fill(id, val) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = val || "—";
  }

  fill("p-firstname", firstName);
  fill("p-lastname",  lastName);
  fill("p-idno",      learner.idNo);
  fill("p-course",    learner.course);
  fill("p-regno",     learner.regNo);
  fill("p-branch",    learner.branch);
  fill("p-contact",   learner.contact);
  fill("p-email",     learner.email);

  /* ── Utilities ────────────────────────────────────────────── */
  function genCode() { return String(Math.floor(100000 + Math.random() * 900000)); }

  function show(id) { var e = document.getElementById(id); if (e) e.classList.remove("hidden"); }
  function hide(id) { var e = document.getElementById(id); if (e) e.classList.add("hidden");    }

  function setStatus(id, html, type) {
    var el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = html;
    el.className = "db-status " + type;
  }

  function maskEmail(e) {
    if (!e || !e.includes("@")) return e;
    var p = e.split("@"); var u = p[0];
    return u.slice(0,2) + "***" + (u.length > 3 ? u.slice(-1) : "") + "@" + p[1];
  }
  function maskPhone(p) {
    p = String(p);
    return p.slice(0,3) + "****" + p.slice(-3);
  }

  /* ══════════════════════════════════════════════════════════
     CHANGE EMAIL
  ══════════════════════════════════════════════════════════ */
  var emailCode = null;

  document.getElementById("btn-email-verify").addEventListener("click", function () {
    var entered = (document.getElementById("email-current").value || "").trim().toLowerCase();
    var system  = (learner.email || "").trim().toLowerCase();

    if (!entered) { setStatus("email-status", "&#10006; Please enter your current registered email.", "error"); return; }
    if (entered !== system) {
      setStatus("email-status", "&#10006; The email entered does not match our records.", "error"); return;
    }

    document.getElementById("email-current").disabled = true;
    this.textContent = "Current Email Verified ✔";
    this.disabled    = true;
    show("email-new-row"); show("email-send-row");
    setStatus("email-status", "&#10003; Current email verified. Enter your new email address below.", "info");
  });

  document.getElementById("btn-email-send").addEventListener("click", function () {
    var newEmail = (document.getElementById("email-new").value || "").trim();
    if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setStatus("email-status", "&#10006; Please enter a valid new email address.", "error"); return;
    }
    if (newEmail.toLowerCase() === (learner.email || "").toLowerCase()) {
      setStatus("email-status", "&#10006; New email must be different from your current email.", "error"); return;
    }
    emailCode = genCode();
    console.log("[DEV] Email verification code:", emailCode);
    document.getElementById("email-new").disabled = true;
    this.textContent = "Code Sent ✔  (Resend)";
    show("email-code-row"); show("btn-email-confirm");
    setStatus("email-status",
      "&#10003; A 6-digit code has been sent to <strong>" + maskEmail(newEmail) + "</strong>." +
      " &nbsp;<em style='color:#888;font-size:10px;'>[Demo code: " + emailCode + "]</em>", "info");
  });

  document.getElementById("btn-email-confirm").addEventListener("click", function () {
    var enteredCode = (document.getElementById("email-code").value || "").trim();
    var newEmail    = (document.getElementById("email-new").value  || "").trim();
    if (!enteredCode) { setStatus("email-status", "&#10006; Please enter the verification code.", "error"); return; }
    if (enteredCode !== emailCode) { setStatus("email-status", "&#10006; Incorrect code. Try again.", "error"); return; }

    /* Update in shared store */
    learner.email = newEmail;
    if (window.MDS) MDS.saveLearner({ email: newEmail });
    fill("p-email", newEmail);
    emailCode = null;

    ["email-current","email-new","email-code"].forEach(function(id){
      var el = document.getElementById(id);
      if (el) { el.value = ""; el.disabled = false; }
    });
    document.getElementById("btn-email-verify").textContent = "Verify Current Email";
    document.getElementById("btn-email-verify").disabled    = false;
    document.getElementById("btn-email-send").textContent   = "Send Verification Code to New Email";
    hide("email-new-row"); hide("email-send-row"); hide("email-code-row"); hide("btn-email-confirm");
    setStatus("email-status", "&#10003; Email updated to <strong>" + newEmail + "</strong>.", "success");
  });

  /* ══════════════════════════════════════════════════════════
     CHANGE CONTACT NUMBER
  ══════════════════════════════════════════════════════════ */
  var contactCode = null;

  document.getElementById("btn-contact-verify").addEventListener("click", function () {
    var entered = (document.getElementById("contact-current").value || "").trim().replace(/\s/g,"");
    var system  = (learner.contact || "").trim().replace(/\s/g,"");
    if (!entered) { setStatus("contact-status", "&#10006; Please enter your current contact number.", "error"); return; }
    if (entered !== system) { setStatus("contact-status", "&#10006; Contact number does not match our records.", "error"); return; }

    document.getElementById("contact-current").disabled = true;
    this.textContent = "Current Number Verified ✔";
    this.disabled    = true;
    show("contact-new-row"); show("contact-send-row");
    setStatus("contact-status", "&#10003; Number verified. Enter your new contact number.", "info");
  });

  document.getElementById("btn-contact-send").addEventListener("click", function () {
    var newNo = (document.getElementById("contact-new").value || "").trim().replace(/\s/g,"");
    if (!newNo || !/^\d{7,15}$/.test(newNo)) { setStatus("contact-status", "&#10006; Enter a valid number (digits only).", "error"); return; }
    if (newNo === (learner.contact || "").replace(/\s/g,"")) { setStatus("contact-status", "&#10006; Must be different from current number.", "error"); return; }

    contactCode = genCode();
    console.log("[DEV] Contact verification code:", contactCode);
    document.getElementById("contact-new").disabled = true;
    this.textContent = "Code Sent ✔  (Resend)";
    show("contact-code-row"); show("btn-contact-confirm");
    setStatus("contact-status",
      "&#10003; Code sent via SMS to <strong>" + maskPhone(newNo) + "</strong>." +
      " &nbsp;<em style='color:#888;font-size:10px;'>[Demo code: " + contactCode + "]</em>", "info");
  });

  document.getElementById("btn-contact-confirm").addEventListener("click", function () {
    var enteredCode = (document.getElementById("contact-code").value || "").trim();
    var newNo       = (document.getElementById("contact-new").value  || "").trim().replace(/\s/g,"");
    if (!enteredCode) { setStatus("contact-status", "&#10006; Please enter the verification code.", "error"); return; }
    if (enteredCode !== contactCode) { setStatus("contact-status", "&#10006; Incorrect code.", "error"); return; }

    learner.contact = newNo;
    if (window.MDS) MDS.saveLearner({ contact: newNo, contactNo: newNo });
    fill("p-contact", newNo);
    contactCode = null;

    ["contact-current","contact-new","contact-code"].forEach(function(id){
      var el = document.getElementById(id);
      if (el) { el.value = ""; el.disabled = false; }
    });
    document.getElementById("btn-contact-verify").textContent = "Verify Current Number";
    document.getElementById("btn-contact-verify").disabled    = false;
    document.getElementById("btn-contact-send").textContent   = "Send Verification Code to New Number";
    hide("contact-new-row"); hide("contact-send-row"); hide("contact-code-row"); hide("btn-contact-confirm");
    setStatus("contact-status", "&#10003; Contact updated to <strong>" + newNo + "</strong>.", "success");
  });

  /* ══════════════════════════════════════════════════════════
     CHANGE PASSWORD
  ══════════════════════════════════════════════════════════ */
  var pwCode = null;

  document.getElementById("pw-confirm").addEventListener("input", function () {
    var hint = document.getElementById("pw-match-hint");
    var pw   = document.getElementById("pw-new").value;
    var cfm  = this.value;
    if (!cfm) { hint.textContent = "\u00a0"; hint.className = "db-hint"; return; }
    if (pw === cfm) { hint.textContent = "\u2714 Passwords match";       hint.className = "hint-ok";  }
    else            { hint.textContent = "\u2716 Passwords do not match"; hint.className = "hint-err"; }
  });

  document.getElementById("btn-pw-send").addEventListener("click", function () {
    var newPw = document.getElementById("pw-new").value;
    var cfmPw = document.getElementById("pw-confirm").value;
    var via   = document.querySelector("input[name='pw-send']:checked").value;
    if (newPw.length < 8)    { setStatus("pw-status", "&#10006; Password must be at least 8 characters.", "error"); return; }
    if (newPw !== cfmPw)     { setStatus("pw-status", "&#10006; Passwords do not match.", "error"); return; }
    var dest  = via === "email" ? (learner.email || "") : (learner.contact || "");
    var label = via === "email"
      ? "email <strong>" + maskEmail(dest) + "</strong>"
      : "SMS to <strong>" + maskPhone(dest) + "</strong>";
    if (!dest || dest === "—") { setStatus("pw-status", "&#10006; No " + via + " found in your profile.", "error"); return; }
    pwCode = genCode();
    console.log("[DEV] Password reset code:", pwCode);
    this.textContent = "Resend Code";
    document.getElementById("pw-new").disabled     = true;
    document.getElementById("pw-confirm").disabled = true;
    show("pw-code-row"); show("pw-confirm-btn-row");
    setStatus("pw-status",
      "&#10003; Code sent via " + label + "." +
      " &nbsp;<em style='color:#888;font-size:10px;'>[Demo code: " + pwCode + "]</em>", "info");
  });

  document.getElementById("btn-pw-confirm").addEventListener("click", function () {
    var enteredCode = (document.getElementById("pw-code").value || "").trim();
    if (!enteredCode) { setStatus("pw-status", "&#10006; Please enter the verification code.", "error"); return; }
    if (enteredCode !== pwCode) { setStatus("pw-status", "&#10006; Incorrect code.", "error"); return; }
    pwCode = null;
    ["pw-new","pw-confirm","pw-code"].forEach(function(id){
      var el = document.getElementById(id);
      if (el) { el.value = ""; el.disabled = false; }
    });
    document.getElementById("pw-match-hint").textContent = "\u00a0";
    document.getElementById("pw-match-hint").className   = "db-hint";
    document.getElementById("btn-pw-send").textContent   = "Send Verification Code";
    hide("pw-code-row"); hide("pw-confirm-btn-row");
    setStatus("pw-status", "&#10003; Password changed successfully.", "success");
  });

})();