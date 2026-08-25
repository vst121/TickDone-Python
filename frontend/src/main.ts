import './style.css';
import { fetchTodos, createTodo, updateTodo, deleteTodo } from './api';
import { Todo, FilterStatus } from './types';

class TodoApp {
  private todos: Todo[] = [];
  private currentFilter: FilterStatus = 'all';
  private searchQuery: string = '';
  private pendingDeleteId: number | null = null;

  constructor() {
    this.initUI();
    this.loadTodos();
  }

  private initUI() {
    const appEl = document.getElementById('app');
    if (!appEl) return;

    appEl.innerHTML = `
      <div class="container">
        <header class="header">
          <h1>
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-check"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>
            TickDone Todo Application
          </h1>
          <p>Organize tasks, track deadlines, and supercharge your productivity</p>
        </header>

        <!-- Stats Bar -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="val" id="stat-total">0</div>
            <div class="lbl">Total</div>
          </div>
          <div class="stat-card active">
            <div class="val" id="stat-active">0</div>
            <div class="lbl">Active</div>
          </div>
          <div class="stat-card completed">
            <div class="val" id="stat-completed">0</div>
            <div class="lbl">Completed</div>
          </div>
          <div class="stat-card overdue">
            <div class="val" id="stat-overdue">0</div>
            <div class="lbl">Overdue</div>
          </div>
        </div>

        <!-- Add Todo Form -->
        <form id="todo-form" class="todo-form">
          <div class="form-row">
            <input 
              type="text" 
              id="todo-title" 
              placeholder="What needs to be done? *" 
              required 
            />
            <button type="submit" class="btn">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Task
            </button>
          </div>
          <div class="form-row flex-wrap">
            <input 
              type="text" 
              id="todo-desc" 
              placeholder="Optional description / notes..." 
            />
            <div style="min-width: 220px;">
              <input 
                type="datetime-local" 
                id="todo-due" 
                title="Optional deadline / due date"
              />
            </div>
          </div>
        </form>

        <!-- Filters & Search Bar -->
        <div class="filters-bar">
          <div class="filter-tabs">
            <button class="filter-tab active" data-filter="all">All</button>
            <button class="filter-tab" data-filter="active">Active</button>
            <button class="filter-tab" data-filter="completed">Completed</button>
            <button class="filter-tab" data-filter="overdue">⚠️ Overdue</button>
          </div>
          <div class="search-box">
            <input 
              type="text" 
              id="search-input" 
              placeholder="🔍 Search tasks..." 
            />
          </div>
        </div>

        <!-- Todo Items Container -->
        <div id="todo-list" class="todo-list">
          <div class="empty-state">Loading tasks...</div>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div id="delete-modal" class="modal-overlay" style="display: none;">
        <div class="modal-content">
          <div class="modal-title">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Delete Task Confirmation
          </div>
          <p class="modal-text">Are you sure you want to delete this task? This action cannot be undone.</p>
          <div class="modal-actions">
            <button id="modal-cancel-btn" class="btn btn-secondary">Cancel</button>
            <button id="modal-confirm-btn" class="btn btn-danger">Delete</button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  private bindEvents() {
    const form = document.getElementById('todo-form') as HTMLFormElement;
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleCreateTodo();
    });

    const filterTabs = document.querySelectorAll('.filter-tab');
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const filter = target.getAttribute('data-filter') as FilterStatus;

        filterTabs.forEach((t) => t.classList.remove('active'));
        target.classList.add('active');

        this.currentFilter = filter;
        this.renderTodos();
      });
    });

    const searchInput = document.getElementById('search-input') as HTMLInputElement;
    searchInput?.addEventListener('input', (e) => {
      this.searchQuery = (e.target as HTMLInputElement).value;
      this.renderTodos();
    });

    const cancelBtn = document.getElementById('modal-cancel-btn');
    const confirmBtn = document.getElementById('modal-confirm-btn');

    cancelBtn?.addEventListener('click', () => this.closeDeleteModal());
    confirmBtn?.addEventListener('click', async () => {
      if (this.pendingDeleteId !== null) {
        await this.handleDeleteTodo(this.pendingDeleteId);
        this.closeDeleteModal();
      }
    });
  }

  private async loadTodos() {
    try {
      this.todos = await fetchTodos();
      this.renderTodos();
    } catch (err) {
      console.error(err);
      const listEl = document.getElementById('todo-list');
      if (listEl) {
        listEl.innerHTML = `<div class="empty-state">❌ Failed to connect to FastAPI backend server.</div>`;
      }
    }
  }

  private async handleCreateTodo() {
    const titleInput = document.getElementById('todo-title') as HTMLInputElement;
    const descInput = document.getElementById('todo-desc') as HTMLInputElement;
    const dueInput = document.getElementById('todo-due') as HTMLInputElement;

    const title = titleInput.value.trim();
    if (!title) return;

    const description = descInput.value.trim() || undefined;
    const due_date = dueInput.value ? new Date(dueInput.value).toISOString() : undefined;

    try {
      const newTodo = await createTodo({ title, description, due_date });
      this.todos.unshift(newTodo);
      
      titleInput.value = '';
      descInput.value = '';
      dueInput.value = '';

      this.renderTodos();
    } catch (err) {
      alert(`Error creating todo: ${(err as Error).message}`);
    }
  }

  private async handleToggleTodo(todo: Todo) {
    try {
      const updated = await updateTodo(todo.id, { is_completed: !todo.is_completed });
      const idx = this.todos.findIndex((t) => t.id === todo.id);
      if (idx !== -1) {
        this.todos[idx] = updated;
      }
      this.renderTodos();
    } catch (err) {
      alert(`Error updating todo: ${(err as Error).message}`);
    }
  }

  private openDeleteModal(todoId: number) {
    this.pendingDeleteId = todoId;
    const modal = document.getElementById('delete-modal');
    if (modal) modal.style.display = 'flex';
  }

  private closeDeleteModal() {
    this.pendingDeleteId = null;
    const modal = document.getElementById('delete-modal');
    if (modal) modal.style.display = 'none';
  }

  private async handleDeleteTodo(todoId: number) {
    try {
      await deleteTodo(todoId);
      this.todos = this.todos.filter((t) => t.id !== todoId);
      this.renderTodos();
    } catch (err) {
      alert(`Error deleting todo: ${(err as Error).message}`);
    }
  }

  private updateStats() {
    const total = this.todos.length;
    const completed = this.todos.filter((t) => t.is_completed).length;
    const active = total - completed;
    const overdue = this.todos.filter((t) => t.is_overdue).length;

    const elTotal = document.getElementById('stat-total');
    const elActive = document.getElementById('stat-active');
    const elCompleted = document.getElementById('stat-completed');
    const elOverdue = document.getElementById('stat-overdue');

    if (elTotal) elTotal.textContent = total.toString();
    if (elActive) elActive.textContent = active.toString();
    if (elCompleted) elCompleted.textContent = completed.toString();
    if (elOverdue) elOverdue.textContent = overdue.toString();
  }

  private renderTodos() {
    this.updateStats();

    const listEl = document.getElementById('todo-list');
    if (!listEl) return;

    let filtered = this.todos;

    if (this.currentFilter === 'active') {
      filtered = filtered.filter((t) => !t.is_completed);
    } else if (this.currentFilter === 'completed') {
      filtered = filtered.filter((t) => t.is_completed);
    } else if (this.currentFilter === 'overdue') {
      filtered = filtered.filter((t) => t.is_overdue);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter((t) => 
        t.title.toLowerCase().includes(q) || 
        (t.description && t.description.toLowerCase().includes(q))
      );
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <p>No tasks found ${this.currentFilter !== 'all' ? `in '${this.currentFilter}' filter` : ''}.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = '';

    filtered.forEach((todo) => {
      const itemEl = document.createElement('div');
      itemEl.className = `todo-item ${todo.is_completed ? 'completed' : ''} ${todo.is_overdue ? 'overdue' : ''}`;

      let dueFormatted = '';
      if (todo.due_date) {
        const d = new Date(todo.due_date);
        dueFormatted = d.toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }

      itemEl.innerHTML = `
        <input 
          type="checkbox" 
          class="todo-checkbox" 
          ${todo.is_completed ? 'checked' : ''} 
          title="${todo.is_completed ? 'Mark active' : 'Mark completed'}"
        />
        <div class="todo-content">
          <div class="todo-title">${this.escapeHtml(todo.title)}</div>
          ${todo.description ? `<div class="todo-desc">${this.escapeHtml(todo.description)}</div>` : ''}
          <div class="todo-meta">
            ${todo.due_date ? `
              <span class="${todo.is_overdue ? 'badge badge-overdue' : 'badge badge-due'}">
                📅 ${dueFormatted} ${todo.is_overdue ? '(Overdue)' : ''}
              </span>
            ` : ''}
            <span>Created ${new Date(todo.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <div class="todo-actions">
          <button class="icon-btn delete-btn" title="Delete Task">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </div>
      `;

      const checkbox = itemEl.querySelector('.todo-checkbox') as HTMLInputElement;
      checkbox.addEventListener('change', () => this.handleToggleTodo(todo));

      const deleteBtn = itemEl.querySelector('.delete-btn');
      deleteBtn?.addEventListener('click', () => this.openDeleteModal(todo.id));

      listEl.appendChild(itemEl);
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new TodoApp();
});
