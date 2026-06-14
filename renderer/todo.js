/* =============================================
   To-Do List — CRUD & localStorage persistence
   ============================================= */

// --- DOM Elements ---
const taskInput = document.getElementById('task-input');
const btnAddTask = document.getElementById('btn-add-task');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const taskCount = document.getElementById('task-count');
const btnClearCompleted = document.getElementById('btn-clear-completed');

// --- Storage ---
const STORAGE_KEY = 'pomodoro-todo-tasks';

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // Corrupted data — reset
  }
  return [];
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// --- State ---
let tasks = loadTasks();

// --- Render ---
function renderTasks() {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyState.classList.remove('hidden');
    taskList.style.display = 'none';
  } else {
    emptyState.classList.add('hidden');
    taskList.style.display = '';
  }

  tasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' completed' : '');
    li.setAttribute('data-index', index);

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(index));

    // Text
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;

    // Delete button (SVG × icon)
    const delBtn = document.createElement('button');
    delBtn.className = 'task-delete';
    delBtn.innerHTML = '✕';
    delBtn.title = '删除任务';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(index);
    });

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(delBtn);
    taskList.appendChild(li);
  });

  updateFooter();
}

function updateFooter() {
  const activeCount = tasks.filter(t => !t.completed).length;
  const totalCount = tasks.length;
  taskCount.textContent = `共 ${totalCount} 项` + (activeCount !== totalCount ? ` · ${activeCount} 项未完成` : '');

  const hasCompleted = tasks.some(t => t.completed);
  btnClearCompleted.style.display = hasCompleted ? '' : 'none';
}

// --- Actions ---
function addTask(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  tasks.push({
    id: Date.now(),
    text: trimmed,
    completed: false,
    createdAt: new Date().toISOString(),
  });

  saveTasks(tasks);
  renderTasks();
  taskInput.value = '';
  taskInput.focus();
}

function toggleTask(index) {
  if (index < 0 || index >= tasks.length) return;
  tasks[index].completed = !tasks[index].completed;
  saveTasks(tasks);
  renderTasks();
}

function deleteTask(index) {
  if (index < 0 || index >= tasks.length) return;
  tasks.splice(index, 1);
  saveTasks(tasks);
  renderTasks();
}

function clearCompleted() {
  const completedCount = tasks.filter(t => t.completed).length;
  if (completedCount === 0) return;

  tasks = tasks.filter(t => !t.completed);
  saveTasks(tasks);
  renderTasks();
}

// --- Event Listeners ---
btnAddTask.addEventListener('click', () => {
  addTask(taskInput.value);
});

taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addTask(taskInput.value);
  }
});

btnClearCompleted.addEventListener('click', clearCompleted);

// --- Init ---
function initTodo() {
  renderTasks();
  // Request notification permission early (shared with pomodoro)
  if (window.Notification && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

initTodo();
