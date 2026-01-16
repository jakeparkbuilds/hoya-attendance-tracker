const state = {
  classes: [
    {
      id: id(),
      name: "Sample Class - Section A",
      students: [],
    },
  ],
  attendanceRecords: {},
  ui: {
    screen: "home",
    selectedClassId: null,
    draftPresentIds: new Set(),
  },
};

const homeScreen = document.getElementById("homeScreen");
const historyScreen = document.getElementById("historyScreen");

const navHomeBtn = document.getElementById("navHomeBtn");
const navHistoryBtn = document.getElementById("navHistoryBtn");
const backToHomeBtn = document.getElementById("backToHomeBtn");

const classSelect = document.getElementById("classSelect");
const newClassBtn = document.getElementById("newClassBtn");
const newClassPanel = document.getElementById("newClassPanel");
const newClassName = document.getElementById("newClassName");
const createClassBtn = document.getElementById("createClassBtn");

const studentName = document.getElementById("studentName");
const studentEmail = document.getElementById("studentEmail");
const addStudentBtn = document.getElementById("addStudentBtn");
const studentsList = document.getElementById("studentsList");
const studentsSummary = document.getElementById("studentsSummary");

const attendanceDate = document.getElementById("attendanceDate");
const attendanceList = document.getElementById("attendanceList");
const markAllPresentBtn = document.getElementById("markAllPresentBtn");
const saveAttendanceBtn = document.getElementById("saveAttendanceBtn");
const toast = document.getElementById("toast");

const historyClassSelect = document.getElementById("historyClassSelect");
const historyFilter = document.getElementById("historyFilter");
const clearHistoryFilterBtn = document.getElementById("clearHistoryFilterBtn");
const historyList = document.getElementById("historyList");

(function init() {
  state.ui.selectedClassId = state.classes[0].id;
  attendanceDate.value = isoDate(new Date());
  bindEvents();
  renderAll();
})();

function bindEvents() {
  navHomeBtn.addEventListener("click", () => setScreen("home"));
  navHistoryBtn.addEventListener("click", () => setScreen("history"));
  backToHomeBtn.addEventListener("click", () => setScreen("home"));

  classSelect.addEventListener("change", () => {
    state.ui.selectedClassId = classSelect.value;
    state.ui.draftPresentIds = new Set();
    renderAll();
  });

  newClassBtn.addEventListener("click", () => {
    newClassPanel.classList.toggle("hidden");
  });

  createClassBtn.addEventListener("click", () => {
    const name = (newClassName.value || "").trim();
    if (!name) return showToast("Class name is required.", true);

    const c = { id: id(), name, students: [] };
    state.classes.push(c);
    state.ui.selectedClassId = c.id;
    newClassName.value = "";
    newClassPanel.classList.add("hidden");
    state.ui.draftPresentIds = new Set();
    renderAll();
    showToast("Class created.");
  });

  addStudentBtn.addEventListener("click", () => {
    const name = (studentName.value || "").trim();
    const email = (studentEmail.value || "").trim().toLowerCase();

    if (!name) return showToast("Student name is required.", true);
    if (!email) return showToast("Student email is required.", true);
    if (!looksLikeEmail(email)) return showToast("That email format looks invalid.", true);

    const cls = getSelectedClass();

    if (cls.students.some(s => s.email.toLowerCase() === email)) {
      return showToast("A student with that email already exists in this class.", true);
    }

    cls.students.push({ id: id(), name, email });

    studentName.value = "";
    studentEmail.value = "";

    renderAll();
    showToast("Student added.");
  });

  markAllPresentBtn.addEventListener("click", () => {
    const cls = getSelectedClass();
    state.ui.draftPresentIds = new Set(cls.students.map(s => s.id));
    renderAttendanceList();
  });

  attendanceDate.addEventListener("change", () => {
    loadDraftFromSaved();
    renderAttendanceList();
  });

  saveAttendanceBtn.addEventListener("click", () => {
    const cls = getSelectedClass();
    const date = attendanceDate.value || isoDate(new Date());

    if (!state.attendanceRecords[cls.id]) state.attendanceRecords[cls.id] = {};
    state.attendanceRecords[cls.id][date] = {
      presentIds: new Set([...state.ui.draftPresentIds]),
    };

    renderAll();
    showToast(`Attendance saved for ${date}.`);
  });

  historyClassSelect.addEventListener("change", renderHistory);
  historyFilter.addEventListener("change", renderHistory);
  clearHistoryFilterBtn.addEventListener("click", () => {
    historyFilter.value = "";
    renderHistory();
  });
}

function renderAll() {
  renderScreen();
  renderClassDropdowns();
  renderStudents();
  loadDraftFromSaved();
  renderAttendanceList();
  renderHistory();
}

function renderScreen() {
  const isHome = state.ui.screen === "home";
  homeScreen.classList.toggle("hidden", !isHome);
  historyScreen.classList.toggle("hidden", isHome);
}

function setScreen(screen) {
  state.ui.screen = screen;
  renderScreen();
  if (screen === "history") renderHistory();
}

function renderClassDropdowns() {
  const options = state.classes
    .map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join("");

  classSelect.innerHTML = options;
  classSelect.value = state.ui.selectedClassId;

  historyClassSelect.innerHTML = options;
  historyClassSelect.value = state.ui.selectedClassId;
}

function renderStudents() {
  const cls = getSelectedClass();
  const count = cls.students.length;

  studentsSummary.textContent = count === 0
    ? "No students yet. Add your first student."
    : `${count} student${count === 1 ? "" : "s"} in this class.`;

  studentsList.innerHTML = cls.students.length === 0
    ? `<div class="note">Add students to start taking attendance.</div>`
    : cls.students.map(s => `
        <div class="item">
          <div class="meta">
            <div class="name">${escapeHtml(s.name)}</div>
            <div class="email">${escapeHtml(s.email)}</div>
          </div>
          <div class="right">
            <button class="btn ghost" data-remove-student="${s.id}">Remove</button>
          </div>
        </div>
      `).join("");

  document.querySelectorAll("[data-remove-student]").forEach(btn => {
    btn.addEventListener("click", () => {
      const sid = btn.getAttribute("data-remove-student");
      removeStudent(sid);
    });
  });
}

function renderAttendanceList() {
  const cls = getSelectedClass();

  if (cls.students.length === 0) {
    attendanceList.innerHTML = `<div class="note">Add students to take attendance.</div>`;
    return;
  }

  attendanceList.innerHTML = cls.students.map(s => {
    const checked = state.ui.draftPresentIds.has(s.id) ? "checked" : "";
    return `
      <div class="att-row">
        <div class="left">
          <div class="name">${escapeHtml(s.name)}</div>
          <div class="email">${escapeHtml(s.email)}</div>
        </div>
        <label class="toggle">
          <span class="badge">${checked ? "Present" : "Absent"}</span>
          <input type="checkbox" data-attend="${s.id}" ${checked} />
        </label>
      </div>
    `;
  }).join("");

  document.querySelectorAll("[data-attend]").forEach(cb => {
    cb.addEventListener("change", () => {
      const sid = cb.getAttribute("data-attend");
      if (cb.checked) state.ui.draftPresentIds.add(sid);
      else state.ui.draftPresentIds.delete(sid);
      renderAttendanceList();
    });
  });
}

function renderHistory() {
  const classId = historyClassSelect.value || state.ui.selectedClassId;
  const recordsForClass = state.attendanceRecords[classId] || {};
  const filterDate = historyFilter.value;

  let dates = Object.keys(recordsForClass).sort((a, b) => b.localeCompare(a));
  if (filterDate) dates = dates.filter(d => d === filterDate);

  if (dates.length === 0) {
    historyList.innerHTML = `<div class="note">No attendance records found for this selection.</div>`;
    return;
  }

  const cls = state.classes.find(c => c.id === classId);

  historyList.innerHTML = dates.map(date => {
    const presentSet = recordsForClass[date]?.presentIds || new Set();
    const presentCount = presentSet.size;
    const total = cls?.students.length || 0;

    const presentNames = [];
    const absentNames = [];

    (cls?.students || []).forEach(s => {
      if (presentSet.has(s.id)) presentNames.push(s.name);
      else absentNames.push(s.name);
    });

    return `
      <div class="card mt">
        <div class="row between">
          <div>
            <div style="font-weight:800">${escapeHtml(cls?.name || "Class")}</div>
            <div class="subtle">${escapeHtml(date)}</div>
          </div>
          <div class="badge">${presentCount}/${total} present</div>
        </div>

        <div class="divider"></div>

        <div class="history-cols">
          <div class="history-col">
            <h3>Present</h3>
            ${presentNames.length ? presentNames.map(n => `<div class="pill">${escapeHtml(n)}</div>`).join("") : `<div class="note">No one marked present.</div>`}
          </div>
          <div class="history-col">
            <h3>Absent</h3>
            ${absentNames.length ? absentNames.map(n => `<div class="pill">${escapeHtml(n)}</div>`).join("") : `<div class="note">No absences.</div>`}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function getSelectedClass() {
  return state.classes.find(c => c.id === state.ui.selectedClassId) || state.classes[0];
}

function removeStudent(studentId) {
  const cls = getSelectedClass();
  cls.students = cls.students.filter(s => s.id !== studentId);
  state.ui.draftPresentIds.delete(studentId);

  const recs = state.attendanceRecords[cls.id] || {};
  Object.keys(recs).forEach(date => {
    recs[date]?.presentIds?.delete(studentId);
  });

  renderAll();
  showToast("Student removed.");
}

function loadDraftFromSaved() {
  const cls = getSelectedClass();
  const date = attendanceDate.value || isoDate(new Date());
  const saved = state.attendanceRecords?.[cls.id]?.[date]?.presentIds;

  if (saved) {
    state.ui.draftPresentIds = new Set([...saved]);
  } else {
    const validIds = new Set(cls.students.map(s => s.id));
    state.ui.draftPresentIds = new Set([...state.ui.draftPresentIds].filter(x => validIds.has(x)));
  }
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.remove("hidden");

  toast.style.borderColor = isError ? "rgba(220,38,38,0.25)" : "rgba(22,163,74,0.25)";
  toast.style.background = isError ? "rgba(220,38,38,0.10)" : "rgba(22,163,74,0.10)";
  toast.style.color = isError ? "#7f1d1d" : "#14532d";

  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 2600);
}

function looksLikeEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isoDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function id() {
  return Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
