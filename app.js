const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const today = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = `health_tracker_${today}`;

const GOALS = { water: 2000, steps: 8000, sleep: 8 };

let state = loadState();
let history = [];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { water: 0, steps: 0, sleep: 0 };
    return { water: 0, steps: 0, sleep: 0, ...JSON.parse(raw) };
  } catch {
    return { water: 0, steps: 0, sleep: 0 };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  document.getElementById("dateLabel").textContent = `Дата: ${today}`;
  document.getElementById("waterVal").textContent = `${state.water} / ${GOALS.water} мл`;
  document.getElementById("stepsVal").textContent = `${state.steps} / ${GOALS.steps}`;
  document.getElementById("sleepVal").textContent = `${state.sleep} / ${GOALS.sleep} ч`;
}

document.querySelectorAll("button[data-metric]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const metric = btn.dataset.metric;
    const add = Number(btn.dataset.add);
    state[metric] += add;
    history.push({ metric, add });
    saveState();
    render();
  });
});

document.getElementById("undoBtn").addEventListener("click", () => {
  const last = history.pop();
  if (!last) return;
  state[last.metric] = Math.max(0, state[last.metric] - last.add);
  saveState();
  render();
});

render();