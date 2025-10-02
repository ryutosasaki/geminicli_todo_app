document.addEventListener('DOMContentLoaded', () => {
    const newTaskInput = document.getElementById('new-task');
    const dueDateInput = document.getElementById('due-date');
    const prioritySelect = document.getElementById('priority');
    const categoryInput = document.getElementById('category');
    const subtaskInput = document.getElementById('subtask');
    const addTaskBtn = document.getElementById('add-task-btn');
    const taskList = document.getElementById('task-list');
    const filterAllBtn = document.getElementById('filter-all');
    const filterActiveBtn = document.getElementById('filter-active');
    const filterCompletedBtn = document.getElementById('filter-completed');
    const searchTaskInput = document.getElementById('search-task');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');
    const sortBySelect = document.getElementById('sort-by');
    const requestNotificationPermissionBtn = document.getElementById('request-notification-permission');

    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all'; // 'all', 'active', 'completed'
    let currentSearchTerm = '';
    let currentSortBy = 'default';

    // Function to save tasks to local storage
    const saveTasks = () => {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    };

    // Request Notification Permission
    requestNotificationPermissionBtn.addEventListener('click', () => {
        if (!('Notification' in window)) {
            alert('このブラウザは通知をサポートしていません。');
            return;
        }
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                alert('通知が許可されました！');
            } else {
                alert('通知が拒否されました。');
            }
        });
    });

    // Check for due date reminders
    const checkReminders = () => {
        if (Notification.permission !== 'granted') return;

        const now = new Date();
        tasks.forEach(task => {
            if (task.dueDate && !task.completed) {
                const dueDate = new Date(task.dueDate);
                const diffTime = dueDate.getTime() - now.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays === 0 && diffTime > 0) { // Due today
                    new Notification('タスク期限のお知らせ', {
                        body: `本日が期限のタスクがあります: ${task.text}`,
                        icon: 'https://www.google.com/s2/favicons?domain=example.com' // Placeholder icon
                    });
                } else if (diffDays === 1) { // Due tomorrow
                    new Notification('タスク期限のお知らせ', {
                        body: `明日が期限のタスクがあります: ${task.text}`,
                        icon: 'https://www.google.com/s2/favicons?domain=example.com'
                    });
                }
            }
        });
    };
    setInterval(checkReminders, 1000 * 60 * 60); // Check every hour
    checkReminders(); // Initial check

    // Function to render tasks based on the current filter, search term, and sort order
    const renderTasks = () => {
        taskList.innerHTML = ''; // Clear current list

        let filteredAndSortedTasks = tasks.filter(task => {
            // Filter by status
            if (currentFilter === 'active') {
                if (task.completed) return false;
            } else if (currentFilter === 'completed') {
                if (!task.completed) return false;
            }

            // Filter by search term
            if (currentSearchTerm && !task.text.toLowerCase().includes(currentSearchTerm.toLowerCase())) {
                return false;
            }
            return true;
        });

        // Apply sorting
        filteredAndSortedTasks.sort((a, b) => {
            const priorityOrder = { 'high': 1, 'medium': 2, 'low': 3 };

            switch (currentSortBy) {
                case 'dueDateAsc':
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'dueDateDesc':
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(b.dueDate) - new Date(a.dueDate);
                case 'priorityHigh':
                    return priorityOrder[a.priority] - priorityOrder[b.priority];
                case 'priorityLow':
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'creationDateAsc':
                    return new Date(a.creationDate) - new Date(b.creationDate);
                case 'creationDateDesc':
                    return new Date(b.creationDate) - new Date(a.creationDate);
                default:
                    return 0; // Default or by original order (which is usually creation order)
            }
        });

        filteredAndSortedTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;
            li.draggable = true; // Enable drag for this item

            const dueDateDisplay = task.dueDate ? `期限: ${task.dueDate}` : '';
            const priorityDisplay = task.priority ? `優先度: <span class="priority-${task.priority}">${task.priority === 'low' ? '低' : task.priority === 'medium' ? '中' : '高'}</span>` : '';
            const categoryDisplay = task.category ? `カテゴリ: <span class="category-tag">${task.category}</span>` : '';
            const subtasksDisplay = task.subtasks && task.subtasks.length > 0 ?
                `<ul class="subtask-list">${task.subtasks.map(sub => `<li class="subtask-item">- ${sub}</li>`).join('')}</ul>` : '';

            li.innerHTML = `
                <input type="checkbox" ${task.completed ? 'checked' : ''}>
                <div class="task-content">
                    <div class="main-info">
                        <span class="task-text">${task.text}</span>
                    </div>
                    <div class="task-meta">
                        ${dueDateDisplay}
                        ${priorityDisplay}
                        ${categoryDisplay}
                    </div>
                    ${subtasksDisplay}
                </div>
                <div class="action-buttons">
                    <button class="edit-btn">✏️</button>
                    <button class="delete-btn">🗑️</button>
                </div>
            `;

            taskList.appendChild(li);
        });
    };

    // Add new task
    addTaskBtn.addEventListener('click', () => {
        const text = newTaskInput.value.trim();
        const dueDate = dueDateInput.value;
        const priority = prioritySelect.value;
        const category = categoryInput.value.trim();
        const subtaskText = subtaskInput.value.trim();

        if (text) {
            const newTask = {
                id: Date.now().toString(),
                text,
                completed: false,
                dueDate,
                priority,
                category,
                subtasks: subtaskText ? [subtaskText] : [], // Simple subtask as array of strings
                creationDate: new Date().toISOString() // For sorting
            };
            tasks.push(newTask);
            newTaskInput.value = '';
            dueDateInput.value = '';
            prioritySelect.value = 'low';
            categoryInput.value = '';
            subtaskInput.value = '';
            saveTasks();
            renderTasks();
        }
    });

    // Handle task actions (toggle complete, edit, delete)
    taskList.addEventListener('click', (e) => {
        const li = e.target.closest('.task-item');
        if (!li) return;

        const taskId = li.dataset.id;
        const taskIndex = tasks.findIndex(t => t.id === taskId);

        if (e.target.type === 'checkbox') {
            tasks[taskIndex].completed = e.target.checked;
            saveTasks();
            renderTasks();
        } else if (e.target.classList.contains('delete-btn')) {
            if (confirm('このタスクを削除してもよろしいですか？')) {
                tasks.splice(taskIndex, 1);
                saveTasks();
                renderTasks();
            }
        } else if (e.target.classList.contains('edit-btn')) {
            const taskTextSpan = li.querySelector('.task-text');
            const currentText = taskTextSpan.textContent;

            const editInput = document.createElement('input');
            editInput.type = 'text';
            editInput.className = 'edit-input';
            editInput.value = currentText;

            taskTextSpan.replaceWith(editInput);

            e.target.textContent = '💾';
            e.target.classList.remove('edit-btn');
            e.target.classList.add('save-btn');

            editInput.focus();

            const saveEdit = () => {
                const newText = editInput.value.trim();
                if (newText && newText !== currentText) {
                    tasks[taskIndex].text = newText;
                    saveTasks();
                }
                editInput.replaceWith(taskTextSpan);
                taskTextSpan.textContent = newText || currentText;
                e.target.textContent = '✏️';
                e.target.classList.remove('save-btn');
                e.target.classList.add('edit-btn');
                renderTasks();
            };

            editInput.addEventListener('blur', saveEdit);
            editInput.addEventListener('keypress', (event) => {
                if (event.key === 'Enter') {
                    saveEdit();
                }
            });

            e.target.addEventListener('click', saveEdit, { once: true });
        }
    });

    // Filter buttons
    const setFilter = (filter) => {
        currentFilter = filter;
        filterAllBtn.classList.remove('active');
        filterActiveBtn.classList.remove('active');
        filterCompletedBtn.classList.remove('active');
        document.getElementById(`filter-${filter}`).classList.add('active');
        renderTasks();
    };

    filterAllBtn.addEventListener('click', () => setFilter('all'));
    filterActiveBtn.addEventListener('click', () => setFilter('active'));
    filterCompletedBtn.addEventListener('click', () => setFilter('completed'));

    // Search functionality
    searchTaskInput.addEventListener('input', (e) => {
        currentSearchTerm = e.target.value;
        renderTasks();
    });

    // Sort functionality
    sortBySelect.addEventListener('change', (e) => {
        currentSortBy = e.target.value;
        renderTasks();
    });

    // Clear completed tasks
    clearCompletedBtn.addEventListener('click', () => {
        if (confirm('完了済みのタスクをすべて削除してもよろしいですか？')) {
            tasks = tasks.filter(task => !task.completed);
            saveTasks();
            renderTasks();
        }
    });

    // Drag and Drop functionality
    let draggedItem = null;

    taskList.addEventListener('dragstart', (e) => {
        draggedItem = e.target;
        setTimeout(() => {
            e.target.classList.add('dragging');
        }, 0);
    });

    taskList.addEventListener('dragend', (e) => {
        e.target.classList.remove('dragging');
        draggedItem = null;
    });

    taskList.addEventListener('dragover', (e) => {
        e.preventDefault(); // Allow drop
        const afterElement = getDragAfterElement(taskList, e.clientY);
        const currentDraggable = document.querySelector('.dragging');
        if (afterElement == null) {
            taskList.appendChild(currentDraggable);
        } else {
            taskList.insertBefore(currentDraggable, afterElement);
        }
    });

    taskList.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!draggedItem) return;

        const droppedOnItem = e.target.closest('.task-item');
        const droppedOnId = droppedOnItem ? droppedOnItem.dataset.id : null;

        const draggedId = draggedItem.dataset.id;
        const draggedTask = tasks.find(t => t.id === draggedId);

        // Remove dragged task from its original position
        tasks = tasks.filter(t => t.id !== draggedId);

        // Find index to insert
        let insertIndex = tasks.length;
        if (droppedOnId) {
            insertIndex = tasks.findIndex(t => t.id === droppedOnId);
            if (insertIndex === -1) insertIndex = tasks.length; // Fallback
        }

        // Insert dragged task at new position
        tasks.splice(insertIndex, 0, draggedTask);

        saveTasks();
        renderTasks(); // Re-render to ensure data model matches DOM
    });

    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: -Infinity }).element;
    }

    // Initial render
    renderTasks();
});
