/* ============================================================
   METRO DRIVING SCHOOL — request.js
   Pulls all learner credentials from sessionStorage (set by
   sindex.html during login/registration) and populates the
   request form header and payload.
   ============================================================ */
(function () {
  "use strict";

  /* ── 1. Session keys (must match sindex.html) ─────────────── */
  const SESSION_KEY = "mds session";   // same key used in sindex.html

  /* ── 2. Load session ──────────────────────────────────────── */
  let session = null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) session = JSON.parse(raw);
  } catch (e) {}

  /* Fallback if no session (direct file open during dev) */
  if (!session) {
    session = {
      regnum   : "MDS/—/—",
      fullname : "Guest Learner",
      course   : "",
      branch   : ""
    };
  }

  /* ── 3. Branch map (mirrors sindex.html branchFromCourse) ─── */
  function branchFromCourse(course) {
    const map = {
      "MDS-B":  "Nairobi — Main Campus",
      "MDS-C":  "Nairobi — Heavy Vehicle Campus (Industrial)",
      "MDS-A":  "Nairobi — Motorcycle Unit (Westlands)",
      "MDS-EB": "Nairobi — Main Campus",
      "MDS-EC": "Nairobi — Heavy Vehicle Campus (Industrial)"
    };
    return map[course] || session.branch || "Nairobi — Main Campus";
  }

  /* ── 4. Populate learner header ───────────────────────────── */
  const fullname = session.fullname || "—";
  const regnum   = session.finalRegNo || session.regnum || "—";
  const branch   = branchFromCourse(session.course);

  /* Avatar: initials from first two name parts */
  const nameParts = fullname.trim().split(/\s+/);
  const initials  = (
    (nameParts[0] ? nameParts[0][0] : "") +
    (nameParts[1] ? nameParts[1][0] : "")
  ).toUpperCase() || "??";

  document.getElementById("learner-avatar").textContent  = initials;
  document.getElementById("learner-regnum").textContent  = regnum;
  document.getElementById("learner-fullname").textContent = fullname.toUpperCase();
  document.getElementById("learner-branch").textContent  = branch;

  /* ── 5. Single shared year (course < 1 year) ──────────────── */
  /* Use the year from the reg number if parseable, else current year */
  let courseYear = new Date().getFullYear();
  const regnoParts = regnum.split("/");
  if (regnoParts.length >= 2) {
    const parsed = parseInt(regnoParts[1], 10);
    if (!isNaN(parsed) && parsed > 2000 && parsed <= courseYear + 1) {
      courseYear = parsed;
    }
  }
  document.getElementById("year-value").textContent = courseYear;

  /* ── 6. Element refs ──────────────────────────────────────── */
  const openModalBtn  = document.getElementById("openModalBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalOverlay  = document.getElementById("modalOverlay");
  const reqText       = document.getElementById("reqText");
  const charCount     = document.getElementById("charCount");
  const savedNote     = document.getElementById("savedNote");
  const sentMsg       = document.getElementById("sentMsg");
  const saveBtn       = document.getElementById("saveBtn");
  const sendBtn       = document.getElementById("sendBtn");
  const modalMeta     = document.getElementById("modalMeta");
  const reqType       = document.getElementById("reqType");
  const startMonth    = document.getElementById("startMonth");
  const endMonth      = document.getElementById("endMonth");

  /* ── 7. Helpers ───────────────────────────────────────────── */
  function showStatus(el, ms) {
    el.classList.add("visible");
    if (ms) setTimeout(() => el.classList.remove("visible"), ms);
  }
  function hideStatus(el) { el.classList.remove("visible"); }

  function buildMeta() {
    const parts = [];
    if (reqType.value)
      parts.push("<strong>Type:</strong> " + reqType.options[reqType.selectedIndex].text);
    if (startMonth.value)
      parts.push("<strong>From:</strong> " + startMonth.value + " " + courseYear);
    if (endMonth.value)
      parts.push("<strong>To:</strong> " + endMonth.value + " " + courseYear);
    parts.push("<strong>Learner:</strong> " + fullname);
    parts.push("<strong>Reg No:</strong> "  + regnum);
    return parts.join(" &nbsp;|&nbsp; ");
  }

  function validate() {
    if (!reqType.value) {
      alert("Please select a Request Type before proceeding.");
      closeModal(); return false;
    }
    if (!reqText.value.trim()) {
      alert("Please type your request before saving or sending.");
      reqText.focus(); return false;
    }
    return true;
  }

  /* ── 8. Modal open / close ────────────────────────────────── */
  function openModal() {
    hideStatus(savedNote);
    hideStatus(sentMsg);
    modalMeta.innerHTML = buildMeta();
    modalOverlay.classList.add("open");
    reqText.focus();
  }
  function closeModal() { modalOverlay.classList.remove("open"); }

  /* ── 9. Character counter ─────────────────────────────────── */
  reqText.addEventListener("input", () => {
    charCount.textContent = reqText.value.length;
  });

  /* ── 10. Save draft ───────────────────────────────────────── */
  function saveRequest() {
    if (!validate()) return;
    hideStatus(sentMsg);

    /* Persist draft to localStorage keyed by reg number */
    const draft = {
      reqType    : reqType.value,
      startMonth : startMonth.value,
      endMonth   : endMonth.value,
      year       : courseYear,
      text       : reqText.value.trim(),
      savedAt    : new Date().toISOString()
    };
    try { localStorage.setItem("mds_draft_" + regnum, JSON.stringify(draft)); } catch(e) {}

    showStatus(savedNote, 3500);
  }

  /* ── 11. Confirm & send ───────────────────────────────────── */
  function sendRequest() {
    if (!validate()) return;
    hideStatus(savedNote);

    const payload = {
      learnerRegNo  : regnum,
      learnerName   : fullname,
      learnerBranch : branch,
      course        : session.course || "—",
      requestType   : reqType.options[reqType.selectedIndex].text,
      startMonth    : startMonth.value || "—",
      endMonth      : endMonth.value   || "—",
      year          : courseYear,
      requestText   : reqText.value.trim(),
      submittedAt   : new Date().toISOString()
    };

    console.log("MDS Request payload:", payload);

    sendBtn.disabled    = true;
    sendBtn.textContent = "Sending…";

    /* Simulate network call */
    setTimeout(() => {
      showStatus(sentMsg);
      sendBtn.disabled    = false;
      sendBtn.innerHTML   = "Confirm &amp; send &#10148;";
      reqText.value       = "";
      charCount.textContent = "0";
      /* Remove draft after successful send */
      try { localStorage.removeItem("mds_draft_" + regnum); } catch(e) {}
      setTimeout(closeModal, 3000);
    }, 900);
  }

  /* ── 12. Restore saved draft if any ──────────────────────── */
  try {
    const savedDraft = localStorage.getItem("mds_draft_" + regnum);
    if (savedDraft) {
      const d = JSON.parse(savedDraft);
      if (d.reqType)    reqType.value    = d.reqType;
      if (d.startMonth) startMonth.value = d.startMonth;
      if (d.endMonth)   endMonth.value   = d.endMonth;
      if (d.text)       reqText.value    = d.text;
      charCount.textContent = reqText.value.length;
    }
  } catch(e) {}

  /* ── 13. Event listeners ──────────────────────────────────── */
  openModalBtn.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);
  saveBtn.addEventListener("click", saveRequest);
  sendBtn.addEventListener("click", sendRequest);

  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalOverlay.classList.contains("open")) closeModal();
  });

  /* Update meta bar live as user changes selects */
  [reqType, startMonth, endMonth].forEach((el) => {
    el.addEventListener("change", () => {
      if (modalOverlay.classList.contains("open")) {
        modalMeta.innerHTML = buildMeta();
      }
    });
  });

})();