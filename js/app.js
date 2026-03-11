'use strict';

/* ===================================================
 * TODO App - State Management
 * =================================================== */

/** @type {{ todos: Todo[], filter: string, search: string, theme: string, nextId: number }} */
const state = {
  todos: [],
  filter: 'all',
  search: '',
  theme: 'light',
  nextId: 1,
};

/**
 * @typedef {{ id: number, text: string, completed: boolean, priority: string, dueDate: string|null, createdAt: string }} Todo
 */

/* ===================================================
 * Persistence
 * =================================================== */

function loadState() {
  try {
    const saved = localStorage.getItem('todo-app-v1');
    if (saved) {
      const parsed = JSON.parse(saved);
      state.todos = parsed.todos || [];
      state.nextId = parsed.nextId || (state.todos.length + 1);
      state.theme = parsed.theme || 'light';
    }
  } catch (e) {
    console.warn('Failed to load state:', e);
  }
}

function saveState() {
  try {
    localStorage.setItem('todo-app-v1', JSON.stringify({
      todos: state.todos,
      nextId: state.nextId,
      theme: state.theme,
    }));
  } catch (e) {
    console.warn('Failed to save state:', e);
  }
}

/* ===================================================
 * Date Helpers
 * =================================================== */

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-');
  return `${y}/${m}/${d}`;
}

function isOverdue(dateStr, completed) {
  if (!dateStr || completed) return false;
  return dateStr < getTodayStr();
}

function isToday(dateStr) {
  if (!dateStr) return false;
  return dateStr === getTodayStr();
}

function getJapaneseDayOfWeek() {
  const days = ['日', '月', '火', '水', '木', '金', '土'];
  return days[new Date().getDay()];
}

/* ===================================================
 * Todo Operations
 * =================================================== */

function addTodo(text, priority, dueDate) {
  const todo = {
    id: state.nextId++,
    text: text.trim(),
    completed: false,
    priority: priority || 'normal',
    dueDate: dueDate || null,
    createdAt: new Date().toISOString(),
  };
  state.todos.unshift(todo);
  saveState();
  return todo;
}

function toggleTodo(id) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveState();
  }
}

function deleteTodo(id) {
  const index = state.todos.findIndex(t => t.id === id);
  if (index !== -1) {
    state.todos.splice(index, 1);
    saveState();
  }
}

function updateTodo(id, text, priority, dueDate) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.text = text.trim();
    todo.priority = priority;
    todo.dueDate = dueDate || null;
    saveState();
  }
}

function clearCompleted() {
  state.todos = state.todos.filter(t => !t.completed);
  saveState();
}

/* ===================================================
 * Filtering
 * =================================================== */

function getFilteredTodos() {
  let filtered = state.todos;

  // テキスト検索
  if (state.search) {
    const q = state.search.toLowerCase();
    filtered = filtered.filter(t => t.text.toLowerCase().includes(q));
  }

  // フィルター
  if (state.filter === 'active') {
    filtered = filtered.filter(t => !t.completed);
  } else if (state.filter === 'completed') {
    filtered = filtered.filter(t => t.completed);
  }

  return filtered;
}

/* ===================================================
 * Rendering
 * =================================================== */

function renderPriorityLabel(priority) {
  const labels = { high: '高優先度', normal: '普通', low: '低優先度' };
  return labels[priority] || priority;
}

function renderTodoItem(todo) {
  const li = document.createElement('li');
  li.className = [
    'todo-item',
    todo.completed ? 'completed' : '',
    `priority-${todo.priority}`,
  ].filter(Boolean).join(' ');
  li.dataset.id = todo.id;

  // チェックボックス
  const checkboxWrapper = document.createElement('label');
  checkboxWrapper.className = 'checkbox-wrapper';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = todo.completed;
  checkbox.setAttribute('aria-label', `${todo.text} - ${todo.completed ? '完了' : '未完了'}`);
  checkbox.addEventListener('change', () => {
    toggleTodo(todo.id);
    render();
  });

  const checkboxCustom = document.createElement('span');
  checkboxCustom.className = 'checkbox-custom';

  checkboxWrapper.appendChild(checkbox);
  checkboxWrapper.appendChild(checkboxCustom);

  // コンテンツ
  const content = document.createElement('div');
  content.className = 'todo-content';

  const textSpan = document.createElement('span');
  textSpan.className = 'todo-text';
  textSpan.textContent = todo.text;
  content.appendChild(textSpan);

  // メタ情報
  const meta = document.createElement('div');
  meta.className = 'todo-meta';

  // 優先度バッジ
  const priorityBadge = document.createElement('span');
  priorityBadge.className = `priority-badge ${todo.priority}`;
  priorityBadge.textContent = renderPriorityLabel(todo.priority);
  meta.appendChild(priorityBadge);

  // 期日バッジ
  if (todo.dueDate) {
    const dueBadge = document.createElement('span');
    dueBadge.className = 'due-date-badge';

    if (isOverdue(todo.dueDate, todo.completed)) {
      dueBadge.classList.add('overdue');
      dueBadge.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> ${formatDate(todo.dueDate)} (期限切れ)`;
    } else if (isToday(todo.dueDate) && !todo.completed) {
      dueBadge.classList.add('today');
      dueBadge.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> 今日まで`;
    } else {
      dueBadge.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> ${formatDate(todo.dueDate)}`;
    }
    meta.appendChild(dueBadge);
  }

  content.appendChild(meta);

  // アクションボタン
  const actions = document.createElement('div');
  actions.className = 'todo-actions';

  const editBtn = document.createElement('button');
  editBtn.className = 'action-btn edit-btn';
  editBtn.title = '編集';
  editBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  editBtn.addEventListener('click', () => openEditModal(todo.id));

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn delete-btn';
  deleteBtn.title = '削除';
  deleteBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
  deleteBtn.addEventListener('click', () => {
    li.classList.add('removing');
    setTimeout(() => {
      deleteTodo(todo.id);
      render();
    }, 200);
  });

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(checkboxWrapper);
  li.appendChild(content);
  li.appendChild(actions);

  return li;
}

function renderStats() {
  const total = state.todos.length;
  const completed = state.todos.filter(t => t.completed).length;
  const active = total - completed;

  const statsText = document.getElementById('statsText');
  const clearBtn = document.getElementById('clearCompletedBtn');

  if (total === 0) {
    statsText.textContent = '';
  } else {
    statsText.textContent = `${active} 件未完了 / 全 ${total} 件`;
  }

  if (completed > 0) {
    clearBtn.style.display = '';
    clearBtn.textContent = `完了済み ${completed} 件を削除`;
  } else {
    clearBtn.style.display = 'none';
  }
}

function render() {
  const list = document.getElementById('todoList');
  const emptyState = document.getElementById('emptyState');
  const filtered = getFilteredTodos();

  list.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.style.display = '';
  } else {
    emptyState.style.display = 'none';
    filtered.forEach(todo => {
      list.appendChild(renderTodoItem(todo));
    });
  }

  renderStats();
}

/* ===================================================
 * Theme
 * =================================================== */

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('themeIcon');
  icon.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  applyTheme(state.theme);
  saveState();
}

/* ===================================================
 * Edit Modal
 * =================================================== */

let editingId = null;

function openEditModal(id) {
  const todo = state.todos.find(t => t.id === id);
  if (!todo) return;

  editingId = id;

  const editInput = document.getElementById('editInput');
  const editDueDate = document.getElementById('editDueDate');

  editInput.value = todo.text;
  editDueDate.value = todo.dueDate || '';

  // 優先度ボタン設定
  setActivePriorityBtn('editPriorityButtons', todo.priority);

  const overlay = document.getElementById('modalOverlay');
  overlay.style.display = 'flex';
  editInput.focus();
  editInput.select();
}

function closeEditModal() {
  editingId = null;
  document.getElementById('modalOverlay').style.display = 'none';
}

function saveEditModal() {
  if (editingId === null) return;

  const text = document.getElementById('editInput').value.trim();
  if (!text) {
    document.getElementById('editInput').focus();
    return;
  }

  const priority = getActivePriority('editPriorityButtons');
  const dueDate = document.getElementById('editDueDate').value;

  updateTodo(editingId, text, priority, dueDate);
  closeEditModal();
  render();
}

/* ===================================================
 * Priority Button Helpers
 * =================================================== */

function setActivePriorityBtn(containerId, priority) {
  const container = document.getElementById(containerId);
  container.querySelectorAll('.priority-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.priority === priority);
  });
}

function getActivePriority(containerId) {
  const container = document.getElementById(containerId);
  const active = container.querySelector('.priority-btn.active');
  return active ? active.dataset.priority : 'normal';
}

/* ===================================================
 * Date Display
 * =================================================== */

function renderDateDisplay() {
  const el = document.getElementById('dateDisplay');
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  el.textContent = `${y}年${m}月${d}日（${getJapaneseDayOfWeek()}）`;
}

/* ===================================================
 * Event Listeners
 * =================================================== */

function initEventListeners() {
  // 追加フォーム
  document.getElementById('addForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('todoInput');
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    const priority = getActivePriority('priorityButtons');
    const dueDate = document.getElementById('dueDateInput').value;

    addTodo(text, priority, dueDate);
    input.value = '';
    document.getElementById('dueDateInput').value = '';
    setActivePriorityBtn('priorityButtons', 'normal');
    input.focus();
    render();
  });

  // 優先度ボタン（追加フォーム）
  document.getElementById('priorityButtons').addEventListener('click', e => {
    const btn = e.target.closest('.priority-btn');
    if (btn) setActivePriorityBtn('priorityButtons', btn.dataset.priority);
  });

  // 優先度ボタン（編集モーダル）
  document.getElementById('editPriorityButtons').addEventListener('click', e => {
    const btn = e.target.closest('.priority-btn');
    if (btn) setActivePriorityBtn('editPriorityButtons', btn.dataset.priority);
  });

  // 検索
  const searchInput = document.getElementById('searchInput');
  const clearSearch = document.getElementById('clearSearch');

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    clearSearch.style.display = state.search ? '' : 'none';
    render();
  });

  clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    state.search = '';
    clearSearch.style.display = 'none';
    searchInput.focus();
    render();
  });

  // フィルター
  document.getElementById('filterGroup').addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.filter = btn.dataset.filter;
    render();
  });

  // 完了済みを削除
  document.getElementById('clearCompletedBtn').addEventListener('click', () => {
    if (confirm('完了済みのタスクをすべて削除しますか？')) {
      clearCompleted();
      render();
    }
  });

  // テーマ切替
  document.getElementById('themeBtn').addEventListener('click', toggleTheme);

  // モーダル
  document.getElementById('cancelEdit').addEventListener('click', closeEditModal);
  document.getElementById('saveEdit').addEventListener('click', saveEditModal);

  document.getElementById('editInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') saveEditModal();
    if (e.key === 'Escape') closeEditModal();
  });

  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) closeEditModal();
  });

  // キーボードショートカット
  document.addEventListener('keydown', e => {
    // Escape でモーダルを閉じる
    if (e.key === 'Escape') {
      if (document.getElementById('modalOverlay').style.display !== 'none') {
        closeEditModal();
      }
    }
    // / で検索にフォーカス
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      document.getElementById('searchInput').focus();
    }
  });
}

/* ===================================================
 * Init
 * =================================================== */

function init() {
  loadState();
  applyTheme(state.theme);
  renderDateDisplay();
  initEventListeners();
  render();
}

init();
