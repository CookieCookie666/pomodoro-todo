/* =============================================
   Pomodoro Timer — State machine & UI logic
   ============================================= */

// --- DOM Elements ---
const timerText = document.getElementById('timer-text');
const modeLabel = document.getElementById('mode-label');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const sessionCount = document.getElementById('session-count');
const ringProgress = document.querySelector('.ring-progress');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const settingsBtn = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const btnSaveSettings = document.getElementById('btn-save-settings');

// Settings inputs
const inputWork = document.getElementById('work-duration');
const inputBreak = document.getElementById('break-duration');
const inputLongBreak = document.getElementById('long-break-duration');
const inputLongInterval = document.getElementById('long-break-interval');

// --- Constants ---
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // ~552.92
ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;

// --- State ---
const STATE = {
  IDLE: 'idle',
  WORKING: 'working',
  BREAK: 'break',
  PAUSED: 'paused',
};

// --- Settings (persisted) ---
const SETTINGS_KEY = 'pomodoro-settings';
let settings = {
  workDuration: 25,       // minutes
  breakDuration: 5,       // minutes
  longBreakDuration: 15,  // minutes
  longBreakInterval: 4,   // sessions before long break
};

// --- Runtime ---
let currentState = STATE.IDLE;
let mode = 'work';          // 'work' | 'break'
let timeRemaining = 0;      // seconds
let totalTime = 0;          // seconds (for progress calculation)
let targetEnd = null;       // timestamp (ms) when timer should finish — avoids Chromium bg throttling
let completedSessions = 0;
let timerInterval = null;
let currentSessionInRound = 0; // tracks position within long-break cycle

// --- Sound ---
function playAlarm() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Play a pleasant three-note chime
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.4);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch (e) {
    // Audio not supported, silently ignore
  }
}

// --- Notification ---
function sendNotification(title, body) {
  try {
    if (Notification.permission === 'granted') {
      new Notification(title, { body, silent: true });
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then(perm => {
        if (perm === 'granted') {
          new Notification(title, { body, silent: true });
        }
      });
    }
  } catch (e) {
    // Notifications not supported
  }
}

// --- Persistence ---
function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      settings = { ...settings, ...parsed };
    }
  } catch (e) {
    // Use defaults
  }
  // Update inputs
  inputWork.value = settings.workDuration;
  inputBreak.value = settings.breakDuration;
  inputLongBreak.value = settings.longBreakDuration;
  inputLongInterval.value = settings.longBreakInterval;
}

function saveSettings() {
  settings.workDuration = Math.max(1, Math.min(120, parseInt(inputWork.value) || 25));
  settings.breakDuration = Math.max(1, Math.min(60, parseInt(inputBreak.value) || 5));
  settings.longBreakDuration = Math.max(5, Math.min(60, parseInt(inputLongBreak.value) || 15));
  settings.longBreakInterval = Math.max(2, Math.min(10, parseInt(inputLongInterval.value) || 4));

  // Update inputs with clamped values
  inputWork.value = settings.workDuration;
  inputBreak.value = settings.breakDuration;
  inputLongBreak.value = settings.longBreakDuration;
  inputLongInterval.value = settings.longBreakInterval;

  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

  // If idle, reset timer to new work duration
  if (currentState === STATE.IDLE) {
    resetTimer();
  }
}

// --- Timer Logic ---
function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  currentState = STATE.IDLE;
  mode = 'work';
  timeRemaining = settings.workDuration * 60;
  totalTime = timeRemaining;
  updateDisplay();
  updateRing(1);
  updateUIForState();
}

function startTimer() {
  if (currentState === STATE.RUNNING) return;

  if (currentState === STATE.PAUSED) {
    // Resume — recalculate target end from stored remaining time
    targetEnd = Date.now() + timeRemaining * 1000;
    currentState = mode === 'work' ? STATE.WORKING : STATE.BREAK;
    startInterval();
    updateUIForState();
    return;
  }

  // Fresh start
  mode = 'work';
  timeRemaining = settings.workDuration * 60;
  totalTime = timeRemaining;
  targetEnd = Date.now() + timeRemaining * 1000;
  currentState = STATE.WORKING;
  startInterval();
  updateUIForState();
}

function pauseTimer() {
  if (currentState !== STATE.WORKING && currentState !== STATE.BREAK) return;
  clearInterval(timerInterval);
  timerInterval = null;
  // Store actual remaining time based on timestamp, not the throttled counter
  timeRemaining = Math.max(0, Math.round((targetEnd - Date.now()) / 1000));
  currentState = STATE.PAUSED;
  updateDisplay();
  updateRing(timeRemaining / totalTime);
  updateUIForState();
}

function startInterval() {
  clearInterval(timerInterval);
  // Tick frequently (250ms) so the ring animates smoothly and the display
  // corrects itself quickly when the window regains focus after being
  // backgrounded.  Chromium throttles setInterval to ~1/min in the
  // background, but we use wall-clock time so the timer is always accurate.
  timerInterval = setInterval(() => {
    const now = Date.now();
    const remaining = Math.max(0, Math.round((targetEnd - now) / 1000));
    timeRemaining = remaining;

    if (timeRemaining <= 0) {
      onTimerComplete();
      return;
    }

    updateDisplay();
    updateRing(timeRemaining / totalTime);
  }, 250);
}

function onTimerComplete() {
  clearInterval(timerInterval);
  timerInterval = null;
  playAlarm();

  if (mode === 'work') {
    // Work session completed
    completedSessions++;
    currentSessionInRound++;
    sessionCount.textContent = completedSessions;

    // Determine break type
    if (currentSessionInRound >= settings.longBreakInterval) {
      // Long break
      mode = 'break';
      timeRemaining = settings.longBreakDuration * 60;
      totalTime = timeRemaining;
      currentSessionInRound = 0;
      sendNotification('🍅 番茄钟', `太棒了！已完成 ${completedSessions} 轮。来段长休息吧～`);
    } else {
      // Short break
      mode = 'break';
      timeRemaining = settings.breakDuration * 60;
      totalTime = timeRemaining;
      sendNotification('🍅 番茄钟', '工作时间结束！休息一下吧～');
    }

    currentState = STATE.BREAK;
  } else {
    // Break ended — go back to work
    mode = 'work';
    timeRemaining = settings.workDuration * 60;
    totalTime = timeRemaining;
    currentState = STATE.WORKING;
    sendNotification('🍅 番茄钟', '休息结束！开始新一轮工作吧～');
  }

  targetEnd = Date.now() + timeRemaining * 1000;
  updateDisplay();
  updateRing(1);
  updateUIForState();
  startInterval();
}

// --- Display ---
function updateDisplay() {
  const mins = Math.floor(timeRemaining / 60);
  const secs = timeRemaining % 60;
  timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Mode label
  if (currentState === STATE.IDLE) {
    modeLabel.textContent = '准备开始';
  } else if (currentState === STATE.PAUSED) {
    modeLabel.textContent = mode === 'work' ? '工作 · 已暂停' : '休息 · 已暂停';
  } else {
    modeLabel.textContent = mode === 'work' ? '🔴 专注工作中' : '🟢 休息中';
  }
}

function updateRing(fraction) {
  const offset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, fraction)));
  ringProgress.style.strokeDashoffset = offset;

  // Color based on mode
  if (mode === 'work') {
    ringProgress.style.stroke = '#e74c3c';
  } else {
    ringProgress.style.stroke = '#2ecc71';
  }
}

function updateUIForState() {
  // Status dot & text
  statusDot.className = 'status-dot';
  statusText.textContent = '';

  switch (currentState) {
    case STATE.IDLE:
      statusDot.classList.add('idle');
      statusText.textContent = '就绪';
      btnStart.innerHTML = '▶ 开始';
      btnStart.disabled = false;
      btnPause.disabled = true;
      break;
    case STATE.WORKING:
      statusDot.classList.add('working');
      statusText.textContent = '工作中';
      btnStart.innerHTML = '▶ 开始';
      btnStart.disabled = true;
      btnPause.disabled = false;
      break;
    case STATE.BREAK:
      statusDot.classList.add('break');
      statusText.textContent = '休息中';
      btnStart.innerHTML = '▶ 开始';
      btnStart.disabled = true;
      btnPause.disabled = false;
      break;
    case STATE.PAUSED:
      statusDot.classList.add('paused');
      statusText.textContent = '已暂停';
      btnStart.innerHTML = '▶ 继续';
      btnStart.disabled = false;
      btnPause.disabled = true;
      break;
  }
}

// --- Event Listeners ---
btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);

settingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('hidden');
});

btnSaveSettings.addEventListener('click', () => {
  saveSettings();
  settingsPanel.classList.add('hidden');
});

// Keyboard shortcut: Space to start/pause
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return; // Don't intercept typing
  if (e.code === 'Space') {
    e.preventDefault();
    if (currentState === STATE.WORKING || currentState === STATE.BREAK) {
      pauseTimer();
    } else {
      startTimer();
    }
  }
});

// --- Init ---
function initPomodoro() {
  loadSettings();
  resetTimer();
  sessionCount.textContent = '0';
}

initPomodoro();
