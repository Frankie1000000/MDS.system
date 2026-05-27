(function () {
  "use strict";

  /* ── Active nav highlight ──────────────────────────────────── */
  const topLinks = document.querySelectorAll(".top-nav ul li a");
  topLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      if (href && href !== "#" && !href.startsWith("#")) {
        topLinks.forEach(function (l) { l.classList.remove("active"); });
        this.classList.add("active");
        return;
      }
      e.preventDefault();
      topLinks.forEach(function (l) { l.classList.remove("active"); });
      this.classList.add("active");
    });
  });

  /* ── Sub-nav links ─────────────────────────────────────────── */
  const subLinks = document.querySelectorAll(".sub-nav ul li a");
  subLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      if (href && href !== "#" && !href.startsWith("#")) {
        subLinks.forEach(function (l) { l.style.fontWeight = "normal"; });
        this.style.fontWeight = "bold";
        return;
      }
      e.preventDefault();
      subLinks.forEach(function (l) { l.style.fontWeight = "normal"; });
      this.style.fontWeight = "bold";
    });
  });

  /* ── Password match live check ────────────────────────────── */
  const pwField      = document.getElementById("reg-password");
  const confirmField = document.getElementById("reg-confirm");
  const pwMatchMsg   = document.getElementById("pw-match-msg");

  function checkPasswordMatch() {
    if (!confirmField || !pwMatchMsg) return;
    const pw  = pwField ? pwField.value : "";
    const cfm = confirmField.value;
    if (cfm === "") { pwMatchMsg.textContent = "\u00a0"; pwMatchMsg.className = "hint"; return; }
    if (pw === cfm) { pwMatchMsg.textContent = "\u2714 Passwords match";       pwMatchMsg.className = "hint hint-ok";  }
    else            { pwMatchMsg.textContent = "\u2716 Passwords do not match"; pwMatchMsg.className = "hint hint-err"; }
  }
  if (pwField)      pwField.addEventListener("input", checkPasswordMatch);
  if (confirmField) confirmField.addEventListener("input", checkPasswordMatch);

  /* ── Registration form submit ─────────────────────────────── */
  const registerBtn = document.getElementById("btn-register");
  if (registerBtn) {
    registerBtn.addEventListener("click", function (e) {
      e.preventDefault();
      const fullName = (document.getElementById("reg-fullname")?.value || "").trim();
      const idNo     = (document.getElementById("reg-idno")?.value     || "").trim();
      const email    = (document.getElementById("reg-email")?.value    || "").trim();
      const contact  = (document.getElementById("reg-contact")?.value  || "").trim();
      const course   = (document.getElementById("reg-course")?.value   || "");
      const password = (document.getElementById("reg-password")?.value || "");
      const confirm  = (document.getElementById("reg-confirm")?.value  || "");

      if (!fullName) { alert("Please enter your Full Name."); return; }
      if (!idNo)     { alert("Please enter your ID / Passport Number."); return; }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert("Please enter a valid Email Address."); return; }
      if (!contact || !/^\d{7,15}$/.test(contact.replace(/\s/g,""))) { alert("Please enter a valid Contact Number."); return; }
      if (!course)             { alert("Please select a Course Code."); return; }
      if (password.length < 8) { alert("Password must be at least 8 characters."); return; }
      if (password !== confirm) { alert("Passwords do not match."); return; }

      const y = new Date().getFullYear();
      const acadYear = y + "/" + (y + 1);

      /* Save to shared MDS store */
      if (window.MDS) {
        MDS.saveLearner({
          fullName: fullName, idNo: idNo, idPassport: idNo,
          email: email, contact: contact, contactNo: contact,
          course: course, drivingCode: course,
          acadYear: acadYear, branch: "", regNo: ""
        });
      }
      window.location.href = "dashboard.html";
    });
  }

  /* ── Login form ───────────────────────────────────────────── */
  const loginBtn = document.querySelector(".btn-login");
  if (loginBtn) {
    loginBtn.addEventListener("click", function () {
      const idField = document.querySelector(".form-table input[type='text']");
      const pwField = document.querySelector(".form-table input[type='password']");
      const id = idField ? idField.value.trim() : "";
      const pw = pwField ? pwField.value.trim() : "";
      if (!id || !pw) { alert("Please enter your Learner ID / Reg. Number and Password."); return; }
      const idPattern = /^[A-Z]{2,6}\/\d{4}\/\d+$/i;
      if (!idPattern.test(id)) { alert("Invalid Learner ID format.\nExpected: MDS/2024/00123"); return; }
      if (window.MDS) {
        var existing = MDS.getLearner();
        if (!existing.regNo) MDS.saveLearner({ regNo: id });
      }
      window.location.href = "dashboard.html";
    });
  }

})();