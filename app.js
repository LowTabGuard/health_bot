const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.colorScheme === "light") {
    document.body.classList.add("light");
  }
}

const DEFAULT_GOALS = { water: 2000, steps: 8000, sleep: 8 };
const GOALS_KEY = "health_goals_v1";
const LOGS_KEY = "health_logs_v1";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadGoals() {
  try {
    return { ...DEFAULT_GOALS, ...JSON.parse(localStorage.getItem(GOALS_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_GOALS };
  }
}

function loadLogs() {
  try {
    return JSON.parse(localStorage.getItem(LOGS_KEY) || "{}");
  } catch {
    return {};
  }
}

let goals = loadGoals();
let logs = loadLogs();
let history = [];
let customMetric = null;

function ensureDay(day) {
  if (!logs[day]) {
    logs[day] = { water: 0, steps: 0, sleep: 0 };
  }
  return logs[day];
}

function saveAll() {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
}

function setStatus(msg) {
  document.getElementById("statusText").textContent = msg;
}

function pct(val, goal) {
  return Math.min(100, Math.round((val / Math.max(1, goal)) * 100));
}

function renderToday() {
  const day = todayKey();
  const s = ensureDay(day);
  document.getElementById("dateLabel").textContent = `Сегодня · ${day}`;

  const wPct = pct(s.water, goals.water);
  document.getElementById("waterVal").textContent = `${s.water} / ${goals.water} мл`;
  document.getElementById("waterPct").textContent = `${wPct}%`;
  document.getElementById("waterBar").style.width = `${wPct}%`;

  const stPct = pct(s.steps, goals.steps);
  document.getElementById("stepsVal").textContent = `${s.steps} / ${goals.steps}`;
  document.getElementById("stepsPct").textContent = `${stPct}%`;
  document.getElementById("stepsBar").style.width = `${stPct}%`;

  const slVal = Number(s.sleep.toFixed(1));
  const slPct = pct(slVal, goals.sleep);
  document.getElementById("sleepVal").textContent = `${slVal} / ${goals.sleep} ч`;
  document.getElementById("sleepPct").textContent = `${slPct}%`;
  document.getElementById("sleepBar").style.width = `${slPct}%`;
}

function renderWeek() {
  const list = document.getElementById("weekList");
  const rows = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const s = logs[key] || { water: 0, steps: 0, sleep: 0 };
    rows.push(
      `<div class="week-row">
        <strong>${key.slice(5)}</strong>
        <span>💧 ${s.water} мл · 🚶 ${s.steps} · 😴 ${Number(s.sleep).toFixed(1)}ч</span>
      </div>`
    );
  }
  list.innerHTML = rows.join("");
}

function renderGoalsForm() {
  document.getElementById("goalWater").value = goals.water;
  document.getElementById("goalSteps").value = goals.steps;
  document.getElementById("goalSleep").value = goals.sleep;
}

function addMetric(metric, delta) {
  const day = todayKey();
  const s = ensureDay(day);
  s[metric] = Math.max(0, Number((s[metric] + delta).toFixed(2)));
  history.push({ day, metric, delta });
  saveAll();
  renderToday();
  setStatus(`Добавлено ${delta} к ${metric}`);
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
    if (tab.dataset.tab === "week") renderWeek();
    if (tab.dataset.tab === "goals") renderGoalsForm();
  });
});

document.querySelectorAll("button[data-add]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const [metric, raw] = btn.dataset.add.split(":");
    addMetric(metric, Number(raw));
  });
});

const modal = document.getElementById("modal");
const modalInput = document.getElementById("modalInput");

document.querySelectorAll("button[data-custom]").forEach((btn) => {
  btn.addEventListener("click", () => {
    customMetric = btn.dataset.custom;
    const labels = { water: "Вода (мл)", steps: "Шаги", sleep: "Сон (часы)" };
    document.getElementById("modalTitle").textContent = `Добавить: ${labels[customMetric]}`;
    modalInput.value = "";
    modal.classList.remove("hidden");
    modalInput.focus();
  });
});

document.getElementById("modalCancel").addEventListener("click", () => {
  modal.classList.add("hidden");
  customMetric = null;
});

document.getElementById("modalOk").addEventListener("click", () => {
  const val = Number(modalInput.value);
  if (!customMetric || !Number.isFinite(val) || val <= 0) return;
  addMetric(customMetric, val);
  modal.classList.add("hidden");
  customMetric = null;
});

document.getElementById("undoBtn").addEventListener("click", () => {
  const last = history.pop();
  if (!last) {
    setStatus("Отменять нечего");
    return;
  }
  const s = ensureDay(last.day);
  s[last.metric] = Math.max(0, Number((s[last.metric] - last.delta).toFixed(2)));
  saveAll();
  renderToday();
  setStatus(`Отменено: -${last.delta} (${last.metric})`);
});

document.getElementById("goalsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  goals = {
    water: Math.max(100, Number(document.getElementById("goalWater").value) || DEFAULT_GOALS.water),
    steps: Math.max(100, Number(document.getElementById("goalSteps").value) || DEFAULT_GOALS.steps),
    sleep: Math.max(0.5, Number(document.getElementById("goalSleep").value) || DEFAULT_GOALS.sleep),
  };
  saveAll();
  renderToday();
  setStatus("Цели сохранены");
  document.querySelector('.tab[data-tab="today"]').click();
});

document.getElementById("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light");
});

document.getElementById("sendBtn").addEventListener("click", () => {
  const day = todayKey();
  const s = ensureDay(day);
  const payload = JSON.stringify({ date: day, ...s, goals });
  if (tg && tg.sendData) {
    tg.sendData(payload);
  } else {
    setStatus("Отправка в чат работает только внутри Telegram");
  }
});

renderToday();