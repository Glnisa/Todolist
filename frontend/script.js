// API Base
const API_URL = 'http://localhost:8080/api';

// State
let currentUser = null;
let currentToken = null;
let currentHabitId = null;

function sanitizeInput(str) {
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
}

async function fetchWithAuth(url, options = {}) {
    if (!options.headers) options.headers = {};
    if (currentToken) {
        options.headers['Authorization'] = `Bearer ${currentToken}`;
    }

    const response = await fetch(url, options);

    if (response.status === 401) {
        logout();
        return;
    }

    return response;
}

// Screens
const screens = {
    login: document.getElementById('login-screen'),
    dashboard: document.getElementById('dashboard-screen'),
    weekly: document.getElementById('weekly-screen'),
    day: document.getElementById('day-screen'),
    free: document.getElementById('free-screen')
};

let currentDayViewDate = null;

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    // Check if audio file needs connected (Base64 placeholder in HTML might be short, but logic handles play)
    // In real app, user might be logged in from localStorage
    const savedUser = localStorage.getItem('penguinUser');
    const savedToken = localStorage.getItem('penguinToken');
    if (savedUser && savedToken) {
        currentUser = JSON.parse(savedUser);
        currentToken = savedToken;
        showScreen('dashboard');
        updateUserInfo();
    } else {
        showScreen('login');
    }

    // Init Flatpickr
    flatpickr("#modalDate", {
        enableTime: true,
        dateFormat: "Y-m-d H:i",
        time_24hr: true,
        locale: "tr",
        theme: "dark",
        minDate: "today"
    });

    initDraggableCards();
});

function initDraggableCards() {
    const grid = document.getElementById('recommendationsGrid');
    const cards = grid.querySelectorAll('.category-card');

    // Load saved order if exists
    const savedOrder = localStorage.getItem('categoryOrder');
    if (savedOrder) {
        const order = JSON.parse(savedOrder);
        const cardArray = Array.from(cards);
        order.forEach(cat => {
            const card = cardArray.find(c => c.dataset.category === cat);
            if (card) grid.appendChild(card);
        });
    }

    cards.forEach(card => {
        card.addEventListener('dragstart', () => {
            card.classList.add('dragging');
        });

        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            saveCategoryOrder();
        });
    });

    grid.addEventListener('dragover', e => {
        e.preventDefault();
        const afterElement = getDragAfterElement(grid, e.clientX);
        const dragging = document.querySelector('.dragging');
        if (afterElement == null) {
            grid.appendChild(dragging);
        } else {
            grid.insertBefore(dragging, afterElement);
        }
    });
}

function getDragAfterElement(container, x) {
    const draggableElements = [...container.querySelectorAll('.category-card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = x - box.left - box.width / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function saveCategoryOrder() {
    const grid = document.getElementById('recommendationsGrid');
    const cards = [...grid.querySelectorAll('.category-card')];
    const order = cards.map(c => c.dataset.category);
    localStorage.setItem('categoryOrder', JSON.stringify(order));
}

function showScreen(screenName) {
    Object.values(screens).forEach(s => {
        s.classList.add('hidden');
        s.classList.remove('active');
    });
    const target = screens[screenName];
    target.classList.remove('hidden');
    // small delay for transition
    setTimeout(() => target.classList.add('active'), 10);

    // Load specific data
    if (screenName === 'weekly') loadMonthly();
    if (screenName === 'free') loadFree();
}

// LOGIN LOGIC
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const email = document.getElementById('email').value;

    try {
        const response = await fetch(`${API_URL}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, email })
        });

        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            currentToken = data.token;
            localStorage.setItem('penguinUser', JSON.stringify(currentUser));
            localStorage.setItem('penguinToken', currentToken);
            showScreen('dashboard');
            updateUserInfo();
        } else {
            const errorText = await response.text();
            alert('Giriş başarısız: ' + errorText);
        }
    } catch (err) {
        console.error(err);
        alert('Sunucu hatası! Backend çalışıyor mu?');
    }
});

function logout() {
    currentUser = null;
    currentToken = null;
    localStorage.removeItem('penguinUser');
    localStorage.removeItem('penguinToken');
    showScreen('login');
}

document.getElementById('logoutBtn').addEventListener('click', logout);

function updateUserInfo() {
    document.getElementById('displayUsername').textContent = currentUser.username;
}

// NAVIGATION
document.getElementById('goToWeekly').addEventListener('click', () => showScreen('weekly'));
document.getElementById('goToFree').addEventListener('click', () => showScreen('free'));
document.getElementById('goToWeeklyFromFree').addEventListener('click', () => showScreen('weekly'));

document.querySelectorAll('.btn-back').forEach(btn => {
    btn.addEventListener('click', () => {
        showScreen(btn.dataset.target);
    });
});

// WEEKLY LOGIC
// MONTHLY LOGIC
let currentViewDate = new Date();

// Timezone-safe date string (avoids UTC offset shifting dates)
function toLocalDateStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

async function loadMonthly() {
    const grid = document.getElementById('weekDaysGrid');
    const monthTitle = document.getElementById('monthTitle');

    grid.innerHTML = '';
    monthTitle.textContent = currentViewDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();

    let startDay = firstDay.getDay();
    if (startDay === 0) startDay = 7;
    startDay--;

    const dayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

    // Padding
    for (let i = 0; i < startDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'day-card empty';
        empty.style.opacity = '0.3';
        grid.appendChild(empty);
    }

    try {
        const res = await fetchWithAuth(`${API_URL}/todos?userId=${currentUser.id}`);
        if (!res) return;
        const allTodos = await res.json();

        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(year, month, d);
            const dateKey = toLocalDateStr(date);
            const dayName = dayNames[(startDay + d - 1) % 7].substring(0, 3);

            const card = document.createElement('div');
            card.className = 'day-card';
            card.style.minHeight = '150px';

            const todayStr = toLocalDateStr(new Date());
            if (dateKey === todayStr) card.style.borderColor = 'var(--accent)';

            card.innerHTML = `
                <div class="day-header" onclick="openDayView('${dateKey}')" style="cursor:pointer">
                    <span class="day-name">${dayName}</span>
                    <span class="day-date">${d}</span>
                </div>
                <ul class="todo-list" id="day-list-${d}" onclick="openDayView('${dateKey}')" style="cursor:pointer"></ul>
            `;
            grid.appendChild(card);

            const list = card.querySelector(`#day-list-${d}`);
            const dayTodos = allTodos.filter(t => t.dueDate && t.dueDate.split('T')[0] === dateKey);
            dayTodos.forEach(t => list.appendChild(createSimpleTodoItem(t)));
        }
    } catch (e) {
        grid.innerHTML = '<div style="padding:20px; color:var(--accent);">Veriler yüklenirken bir hata oluştu.</div>';
    }
}

// Navigation Events
document.getElementById('prevMonthBtn').addEventListener('click', () => {
    currentViewDate.setMonth(currentViewDate.getMonth() - 1);
    loadMonthly();
});

document.getElementById('nextMonthBtn').addEventListener('click', () => {
    currentViewDate.setMonth(currentViewDate.getMonth() + 1);
    loadMonthly();
});

// FREE LOGIC
async function loadFree() {
    try {
        const res = await fetchWithAuth(`${API_URL}/todos?userId=${currentUser.id}`);
        if (!res) return;
        const all = await res.json();

        ['Book', 'Movie', 'Exercise', 'General'].forEach(cat => {
            const list = document.getElementById(`list-${cat}`);
            const items = all.filter(t => t.category === cat && t.type === 'FREE');
            list.innerHTML = '';
            items.forEach(t => list.appendChild(createTodoItem(t)));
        });

        loadHabitsFromData(all);
    } catch (e) { console.error(e); }
}

function loadHabitsFromData(allTodos) {
    const container = document.getElementById('habitsList');
    const habits = allTodos.filter(t => t.isHabit === true);

    container.innerHTML = '';
    habits.forEach(h => {
        const progress = h.habitProgress || new Array(30).fill(false);
        const isComplete = progress.every(p => p === true);
        const isCollapsed = isComplete;

        const div = document.createElement('div');
        div.className = 'habit-card';
        div.innerHTML = `
            <div class="habit-header" onclick="toggleHabit('${h.id}')">
                <h4>🔥 ${h.title} ${isComplete ? '<span style="color:var(--success); font-size:0.8em">(Tamamlandı!)</span>' : ''}</h4>
                <span id="arrow-${h.id}">${isCollapsed ? '▼' : '▲'}</span>
            </div>
            <div class="habit-grid ${isCollapsed ? 'hidden' : ''}" id="habit-grid-${h.id}"></div>
         `;
        container.appendChild(div);

        const grid = div.querySelector(`#habit-grid-${h.id}`);
        progress.forEach((done, idx) => {
            const circle = document.createElement('div');
            circle.className = `habit-day ${done ? 'done' : ''}`;
            if (done) circle.innerHTML = '<img src="assets/status-complete.png">';
            circle.onclick = () => toggleHabitDay(h, idx);
            grid.appendChild(circle);
        });
    });
}

function loadHabits() {
    // Legacy call shim if needed
    fetchWithAuth(`${API_URL}/todos?userId=${currentUser.id}`)
        .then(r => r ? r.json() : null)
        .then(data => { if (data) loadHabitsFromData(data); });
}

window.toggleHabit = (id) => {
    const grid = document.getElementById(`habit-grid-${id}`);
    const arrow = document.getElementById(`arrow-${id}`);

    if (grid.classList.contains('hidden')) {
        grid.classList.remove('hidden');
        arrow.textContent = '▲';
    } else {
        grid.classList.add('hidden');
        arrow.textContent = '▼';
    }
}

async function toggleHabitDay(habit, index) {
    const newProgress = habit.habitProgress || new Array(30).fill(false);
    newProgress[index] = !newProgress[index];

    // Play sound if done
    if (newProgress[index]) {
        // Mock sound play
        //document.getElementById('successSound').play().catch(e=>{});
        showToast('Aferin! Başardın! 🐧');
    }

    // Check if fully complete (all 30) - simple check
    if (newProgress.every(b => b === true)) {
        document.getElementById('celebrationOverlay').classList.remove('hidden');
    }

    await fetchWithAuth(`${API_URL}/todos/${habit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ habitProgress: newProgress })
    });

    loadHabits();
}

function createTodoItem(todo) {
    const container = document.createElement('div');
    container.id = `todo-${todo.id}`;

    const li = document.createElement('li');
    li.className = 'cat-item';
    li.style.borderLeftColor = todo.color || '#3b82f6';

    const iconSrc = todo.completed ? 'assets/status-complete.png' : 'assets/status-incomplete.png';

    // Sub-todo count badge
    let subBadge = '';
    if (todo.subTodos && todo.subTodos.length > 0) {
        const total = todo.subTodos.length;
        const done = todo.subTodos.filter(s => s.completed).length;
        subBadge = `<span style="font-size:0.7rem; background:rgba(255,255,255,0.1); padding:2px 6px; border-radius:8px; margin-left:8px; color:#aaa;">${done}/${total}</span>`;
    }

    li.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px; flex-grow:1">
            <img src="${iconSrc}" class="status-icon" onclick="cycleStatus('${todo.id}', ${todo.completed})">
            <div>
                <span class="todo-title" style="${todo.completed ? 'text-decoration:line-through;opacity:0.6' : ''}">${todo.title}</span>
                ${subBadge}
            </div>
        </div>
        <button class="btn-text" style="font-size:1.2rem" onclick='openEditModal(${JSON.stringify(todo)})'>✏️</button>
    `;
    container.appendChild(li);

    // Render sub-todos with indentation
    if (todo.subTodos && todo.subTodos.length > 0) {
        todo.subTodos.forEach((st, idx) => {
            const subLi = document.createElement('li');
            subLi.className = 'cat-item';
            subLi.style.marginLeft = '30px';
            subLi.style.borderLeftColor = todo.color || '#3b82f6';
            subLi.style.borderLeftWidth = '2px';
            subLi.style.padding = '6px 10px';
            subLi.style.fontSize = '0.85rem';
            subLi.style.opacity = st.completed ? '0.6' : '1';

            const subIcon = st.completed ? 'assets/status-complete.png' : 'assets/status-incomplete.png';
            subLi.innerHTML = `
                <div style="display:flex; align-items:center; gap:8px; flex-grow:1">
                    <img src="${subIcon}" class="status-icon" style="width:18px; height:18px;" onclick="toggleSubTodoRemote('${todo.id}', ${idx}, ${!st.completed})">
                    <span style="${st.completed ? 'text-decoration:line-through' : ''}">${st.title}</span>
                </div>
            `;
            container.appendChild(subLi);
        });
    }

    return container;
}

async function cycleStatus(id, currentCompleted) {
    const nextCompleted = !currentCompleted;

    // UI: Surgical update for parent todo
    const container = document.getElementById(`todo-${id}`);
    if (container) {
        const icon = container.querySelector('.status-icon');
        const span = container.querySelector('.todo-title');
        icon.src = nextCompleted ? 'assets/status-complete.png' : 'assets/status-incomplete.png';
        icon.onclick = () => cycleStatus(id, nextCompleted);
        span.style.textDecoration = nextCompleted ? 'line-through' : 'none';
        span.style.opacity = nextCompleted ? '0.6' : '1';

        // Cascade: update all sub-todo icons in the DOM
        const subItems = container.querySelectorAll('li[style*="margin-left"]');
        subItems.forEach(subLi => {
            const subIcon = subLi.querySelector('.status-icon');
            const subSpan = subLi.querySelector('span');
            if (subIcon) subIcon.src = nextCompleted ? 'assets/status-complete.png' : 'assets/status-incomplete.png';
            if (subSpan) {
                subSpan.style.textDecoration = nextCompleted ? 'line-through' : 'none';
            }
            subLi.style.opacity = nextCompleted ? '0.6' : '1';
        });
    }

    try {
        // Fetch current todo to get sub-todos for cascade
        const res = await fetchWithAuth(`${API_URL}/todos?userId=${currentUser.id}`);
        const all = await res.json();
        const todo = all.find(t => t.id === id);

        const payload = { completed: nextCompleted };

        // Cascade: mark all sub-todos as done/undone too
        if (todo && todo.subTodos && todo.subTodos.length > 0) {
            todo.subTodos.forEach(st => st.completed = nextCompleted);
            payload.subTodos = todo.subTodos;
        }

        await fetchWithAuth(`${API_URL}/todos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        // Surgical badge update (no flicker)
        if (container && todo && todo.subTodos && todo.subTodos.length > 0) {
            const badge = container.querySelector('span[style*="border-radius:8px"]');
            if (badge) {
                const done = todo.subTodos.filter(s => s.completed).length;
                badge.textContent = `${done}/${todo.subTodos.length}`;
            }
        }
    } catch (e) {
        console.error('Update failed, reverting UI');
        refreshCurrentScreen();
    }
}

// Toggle sub-todo completion from the list view (surgical update, no flicker)
window.toggleSubTodoRemote = async (todoId, subIdx, newState) => {
    // Surgical UI update first for instant feel
    const container = document.getElementById(`todo-${todoId}`);
    if (container) {
        const subItems = container.querySelectorAll('li[style*="margin-left"]');
        const subLi = subItems[subIdx];
        if (subLi) {
            const subIcon = subLi.querySelector('.status-icon');
            const subSpan = subLi.querySelector('span');
            subIcon.src = newState ? 'assets/status-complete.png' : 'assets/status-incomplete.png';
            subIcon.onclick = () => toggleSubTodoRemote(todoId, subIdx, !newState);
            if (subSpan) subSpan.style.textDecoration = newState ? 'line-through' : 'none';
            subLi.style.opacity = newState ? '0.6' : '1';
        }
    }

    try {
        // Fetch full todo for update
        const res = await fetchWithAuth(`${API_URL}/todos?userId=${currentUser.id}`);
        const all = await res.json();
        const todo = all.find(t => t.id === todoId);
        if (!todo || !todo.subTodos) return;

        todo.subTodos[subIdx].completed = newState;

        await fetchWithAuth(`${API_URL}/todos/${todoId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subTodos: todo.subTodos })
        });

        // Update the badge count without full refresh
        if (container) {
            const badge = container.querySelector('span[style*="border-radius:8px"]');
            if (badge && todo.subTodos) {
                const done = todo.subTodos.filter(s => s.completed).length;
                badge.textContent = `${done}/${todo.subTodos.length}`;
            }
        }
    } catch (e) {
        console.error('Sub-todo toggle failed:', e);
        refreshCurrentScreen();
    }
}

function createSimpleTodoItem(todo) {
    const li = document.createElement('li');
    li.className = 'cat-item';
    li.style.borderLeftColor = todo.color || '#3b82f6';
    li.style.padding = '5px';
    li.style.fontSize = '0.85rem';

    // Check if fully done (including sub-todos)
    const isDone = todo.completed;

    li.innerHTML = `
        <span style="${isDone ? 'text-decoration:line-through;opacity:0.6' : ''}">${todo.title}</span>
    `;
    return li;
}

async function openDayView(dateStr) {
    currentDayViewDate = dateStr;
    // Parse date parts to avoid UTC timezone shift
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    document.getElementById('dayTitle').textContent = dateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

    showScreen('day');
    loadDayView();
}

async function loadDayView() {
    if (!currentDayViewDate) return;
    const list = document.getElementById('dayTodoList');
    list.innerHTML = '<div class="loading">Yükleniyor...</div>';

    try {
        const res = await fetchWithAuth(`${API_URL}/todos?userId=${currentUser.id}`);
        const all = await res.json();
        const dayTodos = all.filter(t => t.dueDate && t.dueDate.split('T')[0] === currentDayViewDate);

        list.innerHTML = '';
        if (dayTodos.length === 0) {
            list.innerHTML = '<div style="text-align:center; opacity:0.6; margin-top:50px">Bugün için görev yok. 🐧</div>';
        }
        dayTodos.forEach(t => list.appendChild(createTodoItem(t))); // Full item with edit
    } catch (e) {
        console.error(e);
    }
}

document.getElementById('addDayTaskBtn').addEventListener('click', () => {
    openAddModal('Weekly', currentDayViewDate);
});

function refreshCurrentScreen() {
    if (!document.getElementById('weekly-screen').classList.contains('hidden')) loadMonthly();
    else if (!document.getElementById('free-screen').classList.contains('hidden')) loadFree();
    else if (!document.getElementById('day-screen').classList.contains('hidden')) loadDayView();
}

// MODAL & ADDING
let addContext = {}; // stores info about what we are adding

window.openAddModal = (type, dateStr) => {
    // If Habit
    if (type === 'Habit') {
        // simplified
    }
    // If Category
    addContext = { type, dateStr };

    document.getElementById('modalTitle').textContent = type === 'Habit' ? 'Yeni Alışkanlık' : 'Yeni Görev';
    document.getElementById('addModal').classList.remove('hidden');
};

window.openAddHabitModal = () => {
    addContext = { type: 'Habit' };
    document.getElementById('modalTitle').textContent = 'Yeni Alışkanlık';
    document.getElementById('addModal').classList.remove('hidden');
}

window.closeModal = () => {
    document.getElementById('addModal').classList.add('hidden');
    document.getElementById('modalInput').value = '';
};

document.getElementById('saveTaskBtn').addEventListener('click', async () => {
    const rawTitle = document.getElementById('modalInput').value;
    const title = sanitizeInput(rawTitle);
    const color = document.querySelector('.color-btn.selected').dataset.color;
    const dateVal = document.getElementById('modalDate').value;

    const payload = {
        userId: currentUser.id,
        title: title,
        color: color,
        type: addContext.dateStr ? 'WEEKLY' : 'FREE'
    };

    if (addContext.type === 'Habit') {
        payload.isHabit = true;
        payload.habitProgress = new Array(30).fill(false);
        payload.type = 'FREE'; // habits usually in free area
    } else if (['Book', 'Movie', 'Exercise', 'General'].includes(addContext.type)) {
        payload.category = addContext.type;
        payload.type = 'FREE';
    } else {
        // Weekly — format as LocalDateTime for backend
        payload.dueDate = addContext.dateStr + 'T00:00:00';
    }

    if (dateVal) {
        // Flatpickr gives "YYYY-MM-DD HH:mm" — convert to "YYYY-MM-DDTHH:mm:ss"
        payload.dueDate = dateVal.replace(' ', 'T') + ':00';
    }

    await fetchWithAuth(`${API_URL}/todos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    closeModal();
    refreshCurrentScreen();

    // Penguin greeting effect if deadline set
    if (payload.dueDate) {
        showToast('Deadline Eklendi! Penguen takipte... 📧');
    }
});

// EDIT & SUB-TODOS
let editingTodoId = null;
let currentSubTodos = [];

window.openEditModal = (todo) => {
    editingTodoId = todo.id;
    currentSubTodos = todo.subTodos || [];

    document.getElementById('editTodoTitle').value = todo.title;
    renderSubTodos();
    document.getElementById('editTodoModal').classList.remove('hidden');
}

window.closeEditModal = () => {
    document.getElementById('editTodoModal').classList.add('hidden');
    editingTodoId = null;
    currentSubTodos = [];
}

window.renderSubTodos = () => {
    const list = document.getElementById('subTodoList');
    list.innerHTML = '';
    currentSubTodos.forEach((st, idx) => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.gap = '10px';
        li.style.marginBottom = '5px';
        li.innerHTML = `
            <input type="checkbox" ${st.completed ? 'checked' : ''} onchange="toggleSubTodoLocal(${idx})">
            <span style="${st.completed ? 'text-decoration:line-through;opacity:0.6' : ''}">${st.title}</span>
            <button class="btn-text" style="color:var(--danger); margin-left:auto" onclick="removeSubTodoLocal(${idx})">×</button>
        `;
        list.appendChild(li);
    });
}

window.addSubTodo = () => {
    const input = document.getElementById('newSubTodoInput');
    const val = input.value.trim();
    if (!val) return;

    currentSubTodos.push({ title: val, completed: false });
    input.value = '';
    renderSubTodos();
}

window.removeSubTodoLocal = (idx) => {
    currentSubTodos.splice(idx, 1);
    renderSubTodos();
}

window.toggleSubTodoLocal = (idx) => {
    currentSubTodos[idx].completed = !currentSubTodos[idx].completed;
    renderSubTodos();
}

window.saveTodoEdit = async () => {
    if (!editingTodoId) return;
    const title = document.getElementById('editTodoTitle').value;

    await fetchWithAuth(`${API_URL}/todos/${editingTodoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title: title,
            subTodos: currentSubTodos
        })
    });

    closeEditModal();
    refreshCurrentScreen();
}

window.deleteCurrentTodo = async () => {
    if (!editingTodoId) return;
    if (!confirm('Bu görevi tamamen silmek istiyor musunuz?')) return;

    await fetchWithAuth(`${API_URL}/todos/${editingTodoId}`, { method: 'DELETE' });

    closeEditModal();
    refreshCurrentScreen();
}

// Color picker
document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
    });
});

window.closeCelebration = () => {
    document.getElementById('celebrationOverlay').classList.add('hidden');
}

function showToast(msg) {
    const t = document.getElementById('toast');
    document.getElementById('toastMessage').textContent = msg;
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}
