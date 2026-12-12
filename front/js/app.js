const taskForm = document.querySelector('#task-form');
const taskInput = document.querySelector('#task-input');
const categoryInput = document.querySelector('#category-input');
const priorityInput = document.querySelector('#priority-input');
const dueInput = document.querySelector('#due-input');
const searchInput = document.querySelector('#search-input');
const filterCategory = document.querySelector('#filter-category');
const filterStatus = document.querySelector('#filter-status');
const taskList = document.querySelector('#task-list');
const taskCount = document.querySelector('#task-count');
const serverStatus = document.querySelector('#server-status');

const progressState = JSON.parse(localStorage.getItem('dream-progress') || '{}');
let xp = Number(progressState.xp || 0);
let streak = Number(progressState.streak || 0);
let lastActiveDate = progressState.lastActiveDate || '';
let dailyGoal = Number(localStorage.getItem('dream-daily-goal') || 3);

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function saveProgress() {
  localStorage.setItem('dream-progress', JSON.stringify({ xp, streak, lastActiveDate }));
}

function updateGamification(completedToday) {
  const level = Math.floor(xp / 100) + 1;
  const levelProgress = xp % 100;

  document.querySelector('#level-number').textContent = level;
  document.querySelector('#xp-value').textContent = xp;
  document.querySelector('#xp-progress-bar').style.width = levelProgress + '%';
  document.querySelector('#streak-value').textContent = streak;
  document.querySelector('#streak-note').textContent = streak ? 'Keep your momentum going' : 'Complete a task to begin';

  const goalPercent = Math.min(100, Math.round((completedToday / dailyGoal) * 100));
  document.querySelector('#goal-progress-label').textContent = `${completedToday} / ${dailyGoal}`;
  document.querySelector('#goal-progress-bar').style.width = goalPercent + '%';

  if (completedToday >= dailyGoal) {
    document.querySelector('#daily-message').textContent = 'Daily goal complete. Let yourself enjoy it.';
  } else {
    document.querySelector('#daily-message').textContent = 'A small amount of progress is still progress.';
  }
}

async function checkStatus() {
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    if (!response.ok) throw new Error('Server unavailable');

    const status = await response.json();
    serverStatus.innerHTML = '<span class="status-dot"></span><span>' + status.status + ' · ' + status.database + '</span>';
  } catch (error) {
    serverStatus.innerHTML = '<span class="status-dot offline"></span><span>server paused</span>';
  }
}

async function loadStats() {
  try {
    const response = await fetch('/api/stats', { cache: 'no-store' });
    if (!response.ok) throw new Error('Stats unavailable');

    const stats = await response.json();
    const open = stats.total - stats.completed;
    const percent = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

    document.querySelector('#open-count').textContent = open;
    document.querySelector('#completed-count').textContent = stats.completed;
    document.querySelector('#overdue-count').textContent = stats.overdue;
    document.querySelector('#progress-percent').textContent = percent + '%';
    document.querySelector('#progress-ring').style.setProperty('--progress', percent * 3.6 + 'deg');
  } catch (error) {
    document.querySelector('#open-count').textContent = '—';
    document.querySelector('#completed-count').textContent = '—';
    document.querySelector('#overdue-count').textContent = '—';
  }
}

async function loadChallenge() {
  const challenge = document.querySelector('#today-challenge');
  challenge.textContent = 'Choosing a tiny quest…';

  try {
    const response = await fetch('/api/challenge', { cache: 'no-store' });
    if (!response.ok) throw new Error('Challenge unavailable');
    const data = await response.json();
    challenge.textContent = data.challenge;
  } catch (error) {
    challenge.textContent = 'Take one small walk outside.';
  }
}

async function loadTasks() {
  try {
    const params = new URLSearchParams({
      search: searchInput.value,
      category: filterCategory.value,
      status: filterStatus.value
    });

    const response = await fetch('/api/items?' + params.toString(), { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load tasks');

    const items = await response.json();
    renderTasks(items);
    await loadStats();

    const today = todayKey();
    const completedToday = items.filter(item => {
      if (!item.completed || !item.updated_at) return false;
      return String(item.updated_at).startsWith(today);
    }).length;

    updateGamification(completedToday);
  } catch (error) {
    taskCount.textContent = 'Unavailable';
    taskList.innerHTML = '<li class="empty-state">Dream is reconnecting. Check the server, then try again.</li>';
  }
}

function formatDueDate(value) {
  if (!value) return '';
  const date = new Date(value + 'T12:00:00');
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

function renderTasks(items) {
  taskCount.textContent = items.length + (items.length === 1 ? ' task' : ' tasks');
  taskList.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Nothing matches this view. The universe approves.';
    taskList.append(empty);
    return;
  }

  items.forEach(item => {
    const row = document.createElement('li');
    row.className = 'task-row' + (item.completed ? ' completed' : '');

    const toggle = document.createElement('button');
    toggle.className = 'task-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', item.completed ? 'Mark incomplete' : 'Mark complete');
    toggle.textContent = item.completed ? '✓' : '';
    toggle.addEventListener('click', () => updateTask(item));

    const content = document.createElement('div');
    content.className = 'task-content';

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = item.title;

    const metadata = document.createElement('div');
    metadata.className = 'task-meta';

    const category = document.createElement('span');
    category.className = 'category-pill';
    category.textContent = item.category;

    const priority = document.createElement('span');
    priority.className = 'priority-' + item.priority.toLowerCase();
    priority.textContent = item.priority + ' priority';
    metadata.append(category, priority);

    if (item.due_date) {
      const due = document.createElement('span');
      due.className = 'due-date';
      due.textContent = 'Due ' + formatDueDate(item.due_date);
      metadata.append(due);
    }

    content.append(title, metadata);

    const remove = document.createElement('button');
    remove.className = 'task-remove';
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Delete ' + item.title);
    remove.addEventListener('click', () => deleteTask(item.id));

    row.append(toggle, content, remove);
    taskList.append(row);
  });
}

async function updateTask(item) {
  try {
    const response = await fetch('/api/items/' + item.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !item.completed })
    });

    if (!response.ok) throw new Error('Update failed');

    if (!item.completed) {
      xp += 25;
      const today = todayKey();

      if (lastActiveDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        streak = lastActiveDate === yesterdayKey ? streak + 1 : 1;
        lastActiveDate = today;
      }

      saveProgress();

      taskList.querySelectorAll('.task-row').forEach(row => row.classList.remove('completion-burst'));
      const completedRow = [...taskList.querySelectorAll('.task-row')].find(row =>
        row.querySelector('.task-title')?.textContent === item.title
      );
      completedRow?.classList.add('completion-burst');
    }

    await loadTasks();
  } catch (error) {
    taskCount.textContent = 'Update failed';
  }
}

async function deleteTask(id) {
  try {
    await fetch('/api/items/' + id, { method: 'DELETE' });
    await loadTasks();
  } catch (error) {
    taskCount.textContent = 'Delete failed';
  }
}

taskForm.addEventListener('submit', async event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  const response = await fetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      category: categoryInput.value,
      priority: priorityInput.value,
      dueDate: dueInput.value
    })
  });

  if (response.ok) {
    taskForm.reset();
    await loadTasks();
  } else {
    taskCount.textContent = 'Could not add task';
  }
});

let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTasks, 180);
});
filterCategory.addEventListener('change', loadTasks);
filterStatus.addEventListener('change', loadTasks);

document.querySelector('#challenge-mini').addEventListener('click', loadChallenge);
document.querySelector('#goal-edit').addEventListener('click', () => {
  const value = window.prompt('How many tasks is your gentle daily goal?', String(dailyGoal));
  if (value === null) return;

  const nextGoal = Number.parseInt(value, 10);
  if (nextGoal >= 1 && nextGoal <= 20) {
    dailyGoal = nextGoal;
    localStorage.setItem('dream-daily-goal', String(dailyGoal));
    loadTasks();
  }
});

const date = new Date();
document.querySelector('#today-date').textContent = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric'
}).format(date);

updateGamification(0);
checkStatus();
loadChallenge();
loadTasks();
