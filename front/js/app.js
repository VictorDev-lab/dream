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

async function checkStatus() {
  try {
    const response = await fetch('/api/status');
    if (!response.ok) throw new Error('Server unavailable');

    const status = await response.json();
    serverStatus.innerHTML = '<span class="status-dot"></span><span>' + status.status + ' · ' + status.database + '</span>';
  } catch (error) {
    serverStatus.innerHTML = '<span class="status-dot offline"></span><span>offline</span>';
  }
}

async function loadStats() {
  const response = await fetch('/api/stats');
  if (!response.ok) return;

  const stats = await response.json();
  const open = stats.total - stats.completed;
  const percent = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  document.querySelector('#open-count').textContent = open;
  document.querySelector('#completed-count').textContent = stats.completed;
  document.querySelector('#overdue-count').textContent = stats.overdue;
  document.querySelector('#progress-percent').textContent = percent + '%';
  document.querySelector('#progress-ring').style.setProperty('--progress', percent * 3.6 + 'deg');
}

async function loadTasks() {
  const params = new URLSearchParams({
    search: searchInput.value,
    category: filterCategory.value,
    status: filterStatus.value
  });

  const response = await fetch('/api/items?' + params.toString());
  if (!response.ok) throw new Error('Could not load tasks');

  const items = await response.json();
  renderTasks(items);
  loadStats();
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
  await fetch('/api/items/' + item.id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: !item.completed })
  });

  if (!item.completed) {
    taskList.querySelectorAll('.task-row').forEach(row => row.classList.remove('completion-burst'));
    const completedRow = [...taskList.querySelectorAll('.task-row')].find(row =>
      row.querySelector('.task-title')?.textContent === item.title
    );
    completedRow?.classList.add('completion-burst');
  }

  loadTasks();
}

async function deleteTask(id) {
  await fetch('/api/items/' + id, { method: 'DELETE' });
  loadTasks();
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
    loadTasks();
  }
});

let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTasks, 180);
});
filterCategory.addEventListener('change', loadTasks);
filterStatus.addEventListener('change', loadTasks);

checkStatus();
loadTasks();
