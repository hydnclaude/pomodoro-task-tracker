// --- 状態管理 ---
let timeLeft = 25 * 60; // 秒
let totalTime = 25 * 60;
let timerId = null;
let currentMode = "work";
let sessionCount = 0;
let activeTaskId = null;

let tasks = JSON.parse(localStorage.getItem("pomodoroTasks") || "[]");
sessionCount = parseInt(localStorage.getItem("pomodoroSessionCount") || "0", 10);

// --- DOM要素 ---
const timerDisplay = document.getElementById("timerDisplay");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const sessionCountEl = document.getElementById("sessionCount");
const modeButtons = document.querySelectorAll(".mode-btn");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");

// --- アラーム音 ---
function playAlarm() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.6);
  } catch (e) {
    // 再生に失敗しても無視する
  }
}

// --- タイマー表示更新 ---
function updateDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timerDisplay.textContent =
    String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  document.title = timerDisplay.textContent + " - ポモドーロ";
}

// --- モード切り替え ---
function setMode(mode, minutes) {
  currentMode = mode;
  totalTime = minutes * 60;
  timeLeft = totalTime;
  updateDisplay();

  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  clearInterval(timerId);
  timerId = null;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setMode(btn.dataset.mode, Number(btn.dataset.minutes));
  });
});

// --- タイマー制御 ---
function tick() {
  if (timeLeft > 0) {
    timeLeft--;
    updateDisplay();
  } else {
    clearInterval(timerId);
    timerId = null;
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    playAlarm();

    if (currentMode === "work") {
      sessionCount++;
      sessionCountEl.textContent = sessionCount;
      localStorage.setItem("pomodoroSessionCount", String(sessionCount));

      if (activeTaskId !== null) {
        const task = tasks.find((t) => t.id === activeTaskId);
        if (task) {
          task.pomodoros = (task.pomodoros || 0) + 1;
          saveTasks();
          renderTasks();
        }
      }
      alert("お疲れ様でした！休憩しましょう 🍵");
    } else {
      alert("休憩終了！作業に戻りましょう 💪");
    }
  }
}

startBtn.addEventListener("click", () => {
  if (timerId) return;
  timerId = setInterval(tick, 1000);
  startBtn.disabled = true;
  pauseBtn.disabled = false;
});

pauseBtn.addEventListener("click", () => {
  clearInterval(timerId);
  timerId = null;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
});

resetBtn.addEventListener("click", () => {
  clearInterval(timerId);
  timerId = null;
  timeLeft = totalTime;
  updateDisplay();
  startBtn.disabled = false;
  pauseBtn.disabled = true;
});

// --- タスク管理 ---
function saveTasks() {
  localStorage.setItem("pomodoroTasks", JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = "";
  tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = (task.done ? "done " : "") + (task.id === activeTaskId ? "active" : "");
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;
    span.title = "クリックして集中対象に設定";
    span.style.cursor = "pointer";
    span.addEventListener("click", () => {
      activeTaskId = activeTaskId === task.id ? null : task.id;
      renderTasks();
    });

    const badge = document.createElement("span");
    badge.className = "pomo-badge";
    badge.textContent = "🍅 " + (task.pomodoros || 0);

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      if (activeTaskId === task.id) activeTaskId = null;
      saveTasks();
      renderTasks();
    });

    li.append(checkbox, span, badge, delBtn);
    taskList.appendChild(li);
  });
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.push({ id: Date.now(), text, done: false, pomodoros: 0 });
  taskInput.value = "";
  saveTasks();
  renderTasks();
});

// --- 初期化 ---
sessionCountEl.textContent = sessionCount;
updateDisplay();
renderTasks();
