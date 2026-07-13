/* ============================================
   ToDo Pro — Premium JavaScript
   ============================================ */

(function () {
    'use strict';

    // ===== DOM ELEMENTS =====
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const DOM = {
        // Form
        form: $('#todo-form'),
        input: $('#todo-input'),
        btnAdd: $('#btn-add'),
        charCount: $('#char-count'),

        // Category & Priority chips (add form)
        categoryChips: $('#category-chips'),
        priorityChips: $('#priority-chips'),

        // Filters
        filterTabs: $$('.filter-tab'),
        searchInput: $('#search-input'),
        btnClearCompleted: $('#btn-clear-completed'),

        // List
        todoList: $('#todo-list'),
        emptyState: $('#empty-state'),

        // Stats
        completedCount: $('#completed-count'),
        totalCount: $('#total-count'),
        progressFill: $('#progress-fill'),
        progressText: $('#progress-text'),
        statsBadge: $('#stats-badge'),

        // Theme
        btnTheme: $('#btn-theme'),
        themeIcon: $('#theme-icon'),

        // Greeting
        greetingText: $('#greeting-text'),

        // Filter counts
        countAll: $('#count-all'),
        countActive: $('#count-active'),
        countCompleted: $('#count-completed'),

        // Edit Modal
        editModal: $('#edit-modal'),
        editInput: $('#edit-input'),
        editCategoryChips: $('#edit-category-chips'),
        editPriorityChips: $('#edit-priority-chips'),
        modalClose: $('#modal-close'),
        btnCancelEdit: $('#btn-cancel-edit'),
        btnSaveEdit: $('#btn-save-edit'),

        // Confirm Modal
        confirmModal: $('#confirm-modal'),
        confirmMessage: $('#confirm-message'),
        btnCancelConfirm: $('#btn-cancel-confirm'),
        btnConfirmDelete: $('#btn-confirm-delete'),

        // Toast
        toastContainer: $('#toast-container'),
    };

    // ===== STATE =====
    let todos = [];
    let currentFilter = 'all';
    let editingId = null;
    let deletingId = null;
    let selectedCategory = 'all';
    let selectedPriority = 'low';

    // ===== CONSTANTS =====
    const STORAGE_KEY = 'todopro_tasks';
    const THEME_KEY = 'todopro_theme';

    const CATEGORY_LABELS = {
        all: 'Umumiy',
        work: 'Ish',
        personal: 'Shaxsiy',
        study: "O'qish",
        health: 'Salomatlik',
    };

    const CATEGORY_ICONS = {
        all: 'bi-grid-fill',
        work: 'bi-briefcase-fill',
        personal: 'bi-person-fill',
        study: 'bi-mortarboard-fill',
        health: 'bi-heart-pulse-fill',
    };

    const PRIORITY_LABELS = {
        low: 'Past',
        medium: "O'rta",
        high: 'Yuqori',
    };

    // ===== UTILITY FUNCTIONS =====
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    function formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const mins = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (mins < 1) return 'Hozirgina';
        if (mins < 60) return `${mins} daqiqa oldin`;
        if (hours < 24) return `${hours} soat oldin`;
        if (days < 7) return `${days} kun oldin`;
        return date.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });
    }

    function setGreeting() {
        const hour = new Date().getHours();
        let greeting;
        if (hour < 6) greeting = '🌙 Tun xayrli! Yaxshi dam oling';
        else if (hour < 12) greeting = '☀️ Xayrli tong! Bugun nimalar qilasiz?';
        else if (hour < 17) greeting = '🌤️ Xayrli kun! Davom eting';
        else if (hour < 21) greeting = '🌅 Xayrli kech! Bugungi natijalar?';
        else greeting = '🌙 Tun xayrli! Ertaga uchun rejalar?';
        DOM.greetingText.textContent = greeting;
    }

    // ===== LOCAL STORAGE =====
    function saveTodos() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    }

    function loadTodos() {
        const data = localStorage.getItem(STORAGE_KEY);
        todos = data ? JSON.parse(data) : [];
    }

    // ===== THEME =====
    function loadTheme() {
        const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(THEME_KEY, next);
        updateThemeIcon(next);
    }

    function updateThemeIcon(theme) {
        DOM.themeIcon.className = theme === 'dark' ? 'bi bi-moon-stars-fill' : 'bi bi-sun-fill';
    }

    // ===== TOAST NOTIFICATIONS =====
    function showToast(message, type = 'success') {
        const iconMap = {
            success: 'bi-check-circle-fill',
            error: 'bi-x-circle-fill',
            info: 'bi-info-circle-fill',
            warning: 'bi-exclamation-triangle-fill',
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="bi ${iconMap[type]} toast-icon"></i>
            <span>${message}</span>
        `;

        DOM.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ===== UPDATE STATS =====
    function updateStats() {
        const total = todos.length;
        const completed = todos.filter((t) => t.completed).length;
        const active = total - completed;
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

        DOM.totalCount.textContent = total;
        DOM.completedCount.textContent = completed;
        DOM.progressFill.style.width = percent + '%';
        DOM.progressText.textContent = `${percent}% bajarildi`;

        DOM.countAll.textContent = total;
        DOM.countActive.textContent = active;
        DOM.countCompleted.textContent = completed;
    }

    // ===== RENDER TODOS =====
    function getFilteredTodos() {
        let filtered = [...todos];
        const query = DOM.searchInput.value.trim().toLowerCase();

        // Filter by status
        if (currentFilter === 'active') {
            filtered = filtered.filter((t) => !t.completed);
        } else if (currentFilter === 'completed') {
            filtered = filtered.filter((t) => t.completed);
        }

        // Filter by search
        if (query) {
            filtered = filtered.filter((t) => t.text.toLowerCase().includes(query));
        }

        return filtered;
    }

    function renderTodos() {
        const filtered = getFilteredTodos();
        DOM.todoList.innerHTML = '';

        if (filtered.length === 0) {
            DOM.emptyState.classList.add('visible');
        } else {
            DOM.emptyState.classList.remove('visible');

            filtered.forEach((todo, index) => {
                const li = createTodoElement(todo, index);
                DOM.todoList.appendChild(li);
            });
        }

        updateStats();
    }

    function createTodoElement(todo, index) {
        const li = document.createElement('li');
        li.className = `todo-item${todo.completed ? ' completed' : ''}`;
        li.setAttribute('data-id', todo.id);
        li.setAttribute('data-priority', todo.priority);
        li.setAttribute('draggable', 'true');
        li.style.animationDelay = `${index * 0.04}s`;

        li.innerHTML = `
            <label class="custom-checkbox">
                <input type="checkbox" ${todo.completed ? 'checked' : ''} aria-label="Vazifani bajarish">
                <span class="checkmark"><i class="bi bi-check2"></i></span>
            </label>
            <div class="todo-content">
                <p class="todo-text">${escapeHtml(todo.text)}</p>
                <div class="todo-meta">
                    <span class="meta-tag category" data-cat="${todo.category}">
                        <i class="bi ${CATEGORY_ICONS[todo.category]}"></i>
                        ${CATEGORY_LABELS[todo.category]}
                    </span>
                    <span class="meta-tag time">
                        <i class="bi bi-clock"></i>
                        ${formatTime(todo.createdAt)}
                    </span>
                </div>
            </div>
            <div class="todo-actions">
                <button class="btn-action btn-edit" title="Tahrirlash" aria-label="Tahrirlash">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn-action btn-delete" title="O'chirish" aria-label="O'chirish">
                    <i class="bi bi-trash3"></i>
                </button>
            </div>
        `;

        // Event: Toggle complete
        const checkbox = li.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', () => toggleComplete(todo.id));

        // Event: Edit
        const btnEdit = li.querySelector('.btn-edit');
        btnEdit.addEventListener('click', () => openEditModal(todo.id));

        // Event: Delete
        const btnDelete = li.querySelector('.btn-delete');
        btnDelete.addEventListener('click', () => openConfirmModal(todo.id));

        // Drag events
        li.addEventListener('dragstart', handleDragStart);
        li.addEventListener('dragend', handleDragEnd);
        li.addEventListener('dragover', handleDragOver);
        li.addEventListener('drop', handleDrop);
        li.addEventListener('dragleave', handleDragLeave);

        return li;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ===== ADD TODO =====
    function addTodo(text) {
        const todo = {
            id: generateId(),
            text: text.trim(),
            completed: false,
            category: selectedCategory,
            priority: selectedPriority,
            createdAt: Date.now(),
        };

        todos.unshift(todo);
        saveTodos();
        renderTodos();
        showToast('Vazifa qo\'shildi! ✅', 'success');
    }

    // ===== TOGGLE COMPLETE =====
    function toggleComplete(id) {
        const todo = todos.find((t) => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            saveTodos();
            renderTodos();

            if (todo.completed) {
                showToast('Ajoyib! Vazifa bajarildi! 🎉', 'success');
                // Confetti effect on 100%
                const allDone = todos.length > 0 && todos.every((t) => t.completed);
                if (allDone) {
                    setTimeout(() => showToast('🏆 Barcha vazifalar bajarildi! Tabriklaymiz!', 'info'), 500);
                }
            }
        }
    }

    // ===== DELETE TODO =====
    function deleteTodo(id) {
        const item = DOM.todoList.querySelector(`[data-id="${id}"]`);
        if (item) {
            item.classList.add('removing');
            setTimeout(() => {
                todos = todos.filter((t) => t.id !== id);
                saveTodos();
                renderTodos();
                showToast("Vazifa o'chirildi", 'warning');
            }, 400);
        } else {
            todos = todos.filter((t) => t.id !== id);
            saveTodos();
            renderTodos();
        }
    }

    // ===== EDIT TODO =====
    function openEditModal(id) {
        editingId = id;
        const todo = todos.find((t) => t.id === id);
        if (!todo) return;

        DOM.editInput.value = todo.text;

        // Set category chips
        DOM.editCategoryChips.querySelectorAll('.chip').forEach((chip) => {
            chip.classList.toggle('active', chip.dataset.category === todo.category);
        });

        // Set priority chips
        DOM.editPriorityChips.querySelectorAll('.chip').forEach((chip) => {
            chip.classList.toggle('active', chip.dataset.priority === todo.priority);
        });

        DOM.editModal.classList.add('active');
        setTimeout(() => DOM.editInput.focus(), 200);
    }

    function closeEditModal() {
        DOM.editModal.classList.remove('active');
        editingId = null;
    }

    function saveEdit() {
        if (!editingId) return;

        const text = DOM.editInput.value.trim();
        if (!text) {
            showToast('Vazifa matni bo\'sh bo\'lmasligi kerak!', 'error');
            return;
        }

        const todo = todos.find((t) => t.id === editingId);
        if (todo) {
            todo.text = text;

            // Get selected category from edit modal
            const activeCategory = DOM.editCategoryChips.querySelector('.chip.active');
            if (activeCategory) todo.category = activeCategory.dataset.category;

            // Get selected priority from edit modal
            const activePriority = DOM.editPriorityChips.querySelector('.chip.active');
            if (activePriority) todo.priority = activePriority.dataset.priority;

            saveTodos();
            renderTodos();
            showToast('Vazifa yangilandi! ✏️', 'info');
        }

        closeEditModal();
    }

    // ===== CONFIRM DELETE =====
    function openConfirmModal(id) {
        deletingId = id;
        const todo = todos.find((t) => t.id === id);
        if (todo) {
            DOM.confirmMessage.textContent = `"${todo.text.substring(0, 50)}${todo.text.length > 50 ? '...' : ''}" — bu vazifa butunlay o'chiriladi.`;
        }
        DOM.confirmModal.classList.add('active');
    }

    function closeConfirmModal() {
        DOM.confirmModal.classList.remove('active');
        deletingId = null;
    }

    // ===== CLEAR COMPLETED =====
    function clearCompleted() {
        const completedCount = todos.filter((t) => t.completed).length;
        if (completedCount === 0) {
            showToast('Bajarilgan vazifa topilmadi', 'info');
            return;
        }
        todos = todos.filter((t) => !t.completed);
        saveTodos();
        renderTodos();
        showToast(`${completedCount} ta bajarilgan vazifa tozalandi`, 'warning');
    }

    // ===== DRAG & DROP =====
    let draggedItem = null;

    function handleDragStart(e) {
        draggedItem = this;
        this.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
    }

    function handleDragEnd() {
        this.classList.remove('dragging');
        $$('.todo-item').forEach((item) => item.classList.remove('drag-over'));
        draggedItem = null;
    }

    function handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (this !== draggedItem) {
            this.classList.add('drag-over');
        }
    }

    function handleDragLeave() {
        this.classList.remove('drag-over');
    }

    function handleDrop(e) {
        e.preventDefault();
        this.classList.remove('drag-over');

        if (draggedItem && draggedItem !== this) {
            const fromId = draggedItem.dataset.id;
            const toId = this.dataset.id;
            const fromIndex = todos.findIndex((t) => t.id === fromId);
            const toIndex = todos.findIndex((t) => t.id === toId);

            if (fromIndex > -1 && toIndex > -1) {
                const [moved] = todos.splice(fromIndex, 1);
                todos.splice(toIndex, 0, moved);
                saveTodos();
                renderTodos();
            }
        }
    }

    // ===== CHIP SELECTION HELPER =====
    function setupChipSelection(container, callback) {
        container.addEventListener('click', (e) => {
            const chip = e.target.closest('.chip');
            if (!chip) return;

            container.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
            chip.classList.add('active');
            if (callback) callback(chip);
        });
    }

    // ===== EVENT LISTENERS =====
    function bindEvents() {
        // Form submit
        DOM.form.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = DOM.input.value.trim();
            if (!text) {
                showToast('Iltimos, vazifa matnini kiriting!', 'error');
                DOM.input.focus();
                return;
            }
            addTodo(text);
            DOM.input.value = '';
            DOM.charCount.textContent = '0/120';
            DOM.charCount.className = 'char-count';
        });

        // Character count
        DOM.input.addEventListener('input', () => {
            const len = DOM.input.value.length;
            DOM.charCount.textContent = `${len}/120`;
            DOM.charCount.className = 'char-count';
            if (len > 100) DOM.charCount.classList.add('danger');
            else if (len > 80) DOM.charCount.classList.add('warning');
        });

        // Category chips (add form)
        setupChipSelection(DOM.categoryChips, (chip) => {
            selectedCategory = chip.dataset.category;
        });

        // Priority chips (add form)
        setupChipSelection(DOM.priorityChips, (chip) => {
            selectedPriority = chip.dataset.priority;
        });

        // Edit modal chips
        setupChipSelection(DOM.editCategoryChips);
        setupChipSelection(DOM.editPriorityChips);

        // Filter tabs
        DOM.filterTabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                DOM.filterTabs.forEach((t) => t.classList.remove('active'));
                tab.classList.add('active');
                currentFilter = tab.dataset.filter;
                renderTodos();
            });
        });

        // Search
        DOM.searchInput.addEventListener('input', () => renderTodos());

        // Clear completed
        DOM.btnClearCompleted.addEventListener('click', clearCompleted);

        // Theme toggle
        DOM.btnTheme.addEventListener('click', toggleTheme);

        // Edit modal
        DOM.modalClose.addEventListener('click', closeEditModal);
        DOM.btnCancelEdit.addEventListener('click', closeEditModal);
        DOM.btnSaveEdit.addEventListener('click', saveEdit);
        DOM.editModal.addEventListener('click', (e) => {
            if (e.target === DOM.editModal) closeEditModal();
        });

        // Edit input — save on Enter
        DOM.editInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') saveEdit();
            if (e.key === 'Escape') closeEditModal();
        });

        // Confirm modal
        DOM.btnCancelConfirm.addEventListener('click', closeConfirmModal);
        DOM.btnConfirmDelete.addEventListener('click', () => {
            if (deletingId) {
                deleteTodo(deletingId);
                closeConfirmModal();
            }
        });
        DOM.confirmModal.addEventListener('click', (e) => {
            if (e.target === DOM.confirmModal) closeConfirmModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Enter = focus input
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                DOM.input.focus();
            }
            // Escape = close modals
            if (e.key === 'Escape') {
                closeEditModal();
                closeConfirmModal();
            }
        });

        // Update time labels every minute
        setInterval(() => renderTodos(), 60000);
    }

    // ===== INITIALIZE =====
    function init() {
        loadTheme();
        loadTodos();
        setGreeting();
        bindEvents();
        renderTodos();

        // Animate logo on load
        const logo = $('#logo-icon');
        logo.style.transform = 'scale(0)';
        setTimeout(() => {
            logo.style.transition = '0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
            logo.style.transform = 'scale(1)';
        }, 200);
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
