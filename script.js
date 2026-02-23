const form = document.getElementById("todoForm");
const input = document.getElementById("todoInput");
const listEl = document.getElementById("todoList");
const leftCountEl = document.getElementById("leftCount");
const filterButtons = Array.from(document.querySelectorAll(".filter"));
const clearDoneBtn = document.getElementById("clearDoneBtn");
const langBtn = document.getElementById("langBtn");
const appSubtitle = document.getElementById("appSubtitle");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const prioritySelect = document.getElementById("prioritySelect");
const projectSelect = document.getElementById("projectSelect");
const dueInput = document.getElementById("dueInput");
const undoToast = document.getElementById("undoToast");
const undoBtn = document.getElementById("undoBtn");
const toastMsg = document.getElementById("toastMsg");
const btnMenu = document.getElementById("btnMenu");
const btnSearch = document.getElementById("btnSearch");
const btnSettings = document.getElementById("btnSettings");
const appTabs = document.querySelector(".app-tabs");
const tabs = Array.from(document.querySelectorAll(".tab"));
const fab = document.getElementById("fab");
const bottomSheet = document.getElementById("bottomSheet");
const sheetOverlay = document.getElementById("sheetOverlay");
const btnSheetClose = document.getElementById("btnSheetClose");
const sideDrawer = document.getElementById("sideDrawer");
const drawerOverlay = document.getElementById("drawerOverlay");
const btnDrawerClose = document.getElementById("btnDrawerClose");
const projectListEl = document.getElementById("projectList");

const STORAGE_KEY = "todoapp_v1";
const LANG_KEY = "todoapp_lang";

let query = "";
let sortKey = "newest";
let activeFilter = "all";
let activeProject = "all";
let todos = [];
let lastTodos = null;
let undoTimer = null;
let lang = loadLang();

const i18n = {
    ja: {
        langShort: "JA",
        appSubtitle: "追加・完了・削除（まずは最小構成）",
        inputPlaceholder: "やることを入力して Enter",
        addBtn: "追加",
        searchPlaceholder: "検索...",
        sortLabelNewest: "新しい順",
        sortLabelOldest: "古い順",
        sortLabelDoneLast: "完了を下へ",
        priorityHigh: "高い",
        priorityMedium: "普通",
        priorityLow: "低い",
        remaining: "残り：",
        clearDone: "完了済みを削除",
        sortLabelDueSoon: "期限が近い順",
        projectAll: "すべて",
        undoMsg: "操作を取り消せます",
        undoBtn: "元に戻す",
        undone: "元に戻しました",
        projectInbox: "インボックス",
        projectWork: "仕事",
        projectPersonal: "私用",
        markedDone: "完了にしました",
        markedActive: "実行中にしました"
    },
    en: {
        langShort: "EN",
        appSubtitle: "Add, Complete, Delete (Minimal)",
        inputPlaceholder: "What needs to be done?",
        addBtn: "Add",
        searchPlaceholder: "Search...",
        sortLabelNewest: "Newest",
        sortLabelOldest: "Oldest",
        sortLabelDoneLast: "Done last",
        priorityHigh: "High",
        priorityMedium: "Medium",
        priorityLow: "Low",
        remaining: "Remaining: ",
        clearDone: "Clear done",
        sortLabelDueSoon: "Due soon",
        projectAll: "All",
        undoMsg: "Action completed",
        undoBtn: "Undo",
        undone: "Action undone",
        projectInbox: "Inbox",
        projectWork: "Work",
        projectPersonal: "Personal",
        markedDone: "Marked as done",
        markedActive: "Marked as active"
    }
};

function t(key) { return i18n[lang][key]; }

function loadLang() {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "ja" || saved === "en") return saved;
    const nav = navigator.language || "";
    return nav.startsWith("en") ? "en" : "ja";
}

function saveLang() {
    localStorage.setItem(LANG_KEY, lang);
}

function applyI18n() {
    if (langBtn) langBtn.textContent = t("langShort");
    if (appSubtitle) appSubtitle.textContent = t("appSubtitle");
    if (input) input.placeholder = t("inputPlaceholder");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");

    // Update button text if it exists (assuming the one in form)
    const addBtn = form?.querySelector(".btn");
    if (addBtn) addBtn.textContent = t("addBtn");

    if (clearDoneBtn) clearDoneBtn.textContent = t("clearDone");

    if (sortSelect) {
        Array.from(sortSelect.options).forEach(opt => {
            if (opt.value === "newest") opt.textContent = t("sortLabelNewest");
            if (opt.value === "oldest") opt.textContent = t("sortLabelOldest");
            if (opt.value === "doneLast") opt.textContent = t("sortLabelDoneLast");
            if (opt.value === "dueSoon") opt.textContent = t("sortLabelDueSoon");
        });
    }

    if (prioritySelect) {
        Array.from(prioritySelect.options).forEach(opt => {
            if (opt.value === "high") opt.textContent = t("priorityHigh");
            if (opt.value === "medium") opt.textContent = t("priorityMedium");
            if (opt.value === "low") opt.textContent = t("priorityLow");
        });
    }

    if (projectSelect) {
        Array.from(projectSelect.options).forEach(opt => {
            if (opt.value === "all") opt.textContent = t("projectAll");
            if (opt.value === "inbox") opt.textContent = t("projectInbox");
            if (opt.value === "work") opt.textContent = t("projectWork");
            if (opt.value === "personal") opt.textContent = t("projectPersonal");
        });
    }

    document.documentElement.lang = lang;
}

function priorityChipText(priority) {
    if (lang === "ja") {
        return priority === "high" ? "高" : priority === "low" ? "低" : "普";
    }
    return priority === "high" ? "HIGH" : priority === "low" ? "LOW" : "MED";
}

function saveTodos() {
    try {
        const state = {
            todos,
            activeFilter,
            sortKey,
            query,
            activeProject
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
        console.warn("Failed to save todos", e);
    }
}

function loadTodos() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);

        // Backward compatibility: if data is an array, it's just todos
        if (Array.isArray(data)) {
            todos = normalizeTodos(data);
        } else if (data && typeof data === 'object') {
            todos = normalizeTodos(data.todos || []);
            activeFilter = data.activeFilter || "all";
            sortKey = data.sortKey || "newest";
            query = data.query || "";
            activeProject = data.activeProject || "all";
            // Sync UI state
            searchInput.value = query;
            sortSelect.value = sortKey;
            projectSelect.value = activeProject;
        }
    } catch (e) {
        console.warn("Failed to load todos", e);
        todos = [];
    }
}

function normalizePriority(p) {
    if (p === "high" || p === "medium" || p === "low") return p;
    if (p === "高い") return "high";
    if (p === "普通") return "medium";
    if (p === "低い") return "low";
    return "medium";
}

function normalizeTodos(list) {
    return list
        .filter(t => t && typeof t.id === "string" && typeof t.text === "string")
        .map(t => ({
            id: t.id,
            text: t.text,
            done: !!t.done,
            priority: normalizePriority(t.priority),
            projectId: t.projectId || "inbox",
            dueDate: t.dueDate || null,
            createdAt: t.createdAt || Date.now()
        }));
}

function uid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function render() {
    // 1. Filtering
    let visible = todos.filter(t => {
        // Tab Filter
        if (activeFilter === "active" && t.done) return false;
        if (activeFilter === "done" && !t.done) return false;

        // Search Filter
        if (query && !t.text.toLowerCase().includes(query.toLowerCase())) return false;

        // Project Filter
        if (activeProject !== "all" && t.projectId !== activeProject) return false;

        return true;
    });

    // 2. Sorting
    visible.sort((a, b) => {
        if (sortKey === "newest") return b.createdAt - a.createdAt;
        if (sortKey === "oldest") return a.createdAt - b.createdAt;
        if (sortKey === "doneLast") {
            if (a.done !== b.done) return a.done ? 1 : -1;
            return b.createdAt - a.createdAt;
        }
        if (sortKey === "dueSoon") {
            if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return a.dueDate.localeCompare(b.dueDate);
        }
        return 0;
    });

    listEl.innerHTML = "";
    visible.forEach(todo => {
        const li = document.createElement("li");
        li.className = "todo-item" + (todo.done ? " is-done" : "");
        li.dataset.id = todo.id;

        const left = document.createElement("div");
        left.className = "todo-left";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = todo.done;
        checkbox.addEventListener("change", () => toggleTodo(todo.id));

        const text = document.createElement("div");
        text.className = "todo-text";
        text.textContent = todo.text;
        text.addEventListener("dblclick", () => startEdit(todo.id));

        const priorityLabel = todo.priority === "high" ? t("priorityHigh")
            : todo.priority === "low" ? t("priorityLow")
                : t("priorityMedium");

        // Due date calculation (Step B: Stable parsing)
        let dueClass = "";
        if (todo.dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const due = new Date(todo.dueDate + "T00:00:00");
            const diffDays = Math.floor((due - today) / 86400000);

            if (diffDays < 0) dueClass = "is-overdue";
            else if (diffDays === 0) dueClass = "is-today";
            else if (diffDays <= 3) dueClass = "is-soon";
        }
        if (dueClass) li.classList.add(dueClass);

        const chip = document.createElement("span");
        chip.className = `priority-chip priority-${todo.priority}`;
        chip.textContent = priorityChipText(todo.priority);
        chip.title = priorityLabel;

        left.appendChild(checkbox);
        left.appendChild(chip);
        if (todo.dueDate) {
            const badge = document.createElement("span");
            badge.className = "due-badge";
            if (dueClass) badge.classList.add(dueClass); // Apply status to badge
            badge.textContent = todo.dueDate;
            left.appendChild(badge);
        }
        left.appendChild(text);

        const delBtn = document.createElement("button");
        delBtn.className = "icon-btn";
        delBtn.type = "button";
        delBtn.textContent = "×";
        delBtn.setAttribute("aria-label", "Delete");
        delBtn.addEventListener("click", () => deleteTodo(todo.id));

        li.appendChild(left);
        li.appendChild(delBtn);
        listEl.appendChild(li);
    });

    const leftCount = todos.filter(t => !t.done).length;
    leftCountEl.textContent = String(leftCount);
    // Add "Remaining" label
    const countContainer = leftCountEl.parentElement;
    if (countContainer) {
        const remainingLabel = countContainer.childNodes[0];
        if (remainingLabel.nodeType === Node.TEXT_NODE) {
            remainingLabel.textContent = t("remaining");
        }
    }

    const hasDone = todos.some(t => t.done);
    clearDoneBtn.disabled = !hasDone;

    filterButtons.forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.filter === activeFilter);
    });

    syncAppBarTabs();
    renderProjectList();
}

function renderProjectList() {
    if (!projectListEl) return;
    projectListEl.innerHTML = "";

    const projects = [
        { id: "inbox", label: t("projectInbox") },
        { id: "work", label: t("projectWork") },
        { id: "personal", label: t("projectPersonal") }
    ];

    // Add All option
    const allItem = createDrawerItem("all", t("projectAll"));
    projectListEl.appendChild(allItem);

    projects.forEach(p => {
        const count = todos.filter(t => t.projectId === p.id && !t.done).length;
        const item = createDrawerItem(p.id, p.label, count);
        projectListEl.appendChild(item);
    });
}

function createDrawerItem(id, label, count) {
    const li = document.createElement("li");
    li.className = "drawer-item" + (activeProject === id ? " is-active" : "");
    li.innerHTML = `<span>${label}</span> ${count !== undefined ? `<span class="count">${count}</span>` : ""}`;
    li.addEventListener("click", () => {
        activeProject = id;
        projectSelect.value = id; // Sync with hidden select
        saveTodos();
        render();
        toggleDrawer(false);
    });
    return li;
}

function syncAppBarTabs() {
    tabs.forEach(tab => {
        tab.classList.toggle("is-active", tab.dataset.filter === activeFilter);
    });
}

function addTodo(text, priority, dueDate) {
    const projectId = activeProject === "all" ? "inbox" : activeProject;
    todos.unshift({
        id: uid(),
        text,
        done: false,
        priority: normalizePriority(priority),
        projectId,
        dueDate: dueDate || null,
        createdAt: Date.now()
    });
    saveTodos();
    render();
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    saveForUndo();
    todo.done = !todo.done;
    saveTodos();
    render();
    showUndoToast(todo.done ? t("markedDone") : t("markedActive"));
}

function deleteTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    saveForUndo();
    todos = todos.filter(t => t.id !== id);
    saveTodos();
    render();
    showUndoToast(`Deleted "${todo.text}"`);
}

function clearDone() {
    const doneCount = todos.filter(t => t.done).length;
    if (doneCount === 0) return;
    saveForUndo();
    todos = todos.filter(t => !t.done);
    saveTodos();
    render();
    showUndoToast(`Cleared ${doneCount} tasks`);
}

function saveForUndo() {
    lastTodos = JSON.parse(JSON.stringify(todos));
}

function showUndoToast(msg) {
    if (undoTimer) clearTimeout(undoTimer);
    toastMsg.textContent = msg || t("undoMsg");
    undoToast.classList.remove("hidden");
    undoTimer = setTimeout(() => {
        undoToast.classList.add("hidden");
    }, 5000);
}

function undoAction() {
    if (!lastTodos) {
        console.warn("Undo: No lastTodos found");
        return;
    }
    console.log("Undo: Restoring state", lastTodos);
    todos.length = 0;
    todos.push(...lastTodos);
    lastTodos = null;
    if (undoTimer) clearTimeout(undoTimer);
    undoToast.classList.add("hidden");
    saveTodos();
    render();
}

function startEdit(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const li = listEl.querySelector(`li[data-id="${id}"]`);
    const textEl = li?.querySelector(".todo-text");
    if (!textEl) return;

    const editor = document.createElement("input");
    editor.type = "text";
    editor.value = todo.text;
    editor.className = "todo-input";
    editor.style.height = "34px";
    editor.style.flex = "1";

    const originalText = todo.text;

    function commit() {
        const next = editor.value.trim();
        if (next && next !== originalText) {
            todo.text = next;
            saveTodos();
        }
        render();
    }

    editor.addEventListener("keydown", (e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") render();
    });
    editor.addEventListener("blur", commit);

    textEl.replaceWith(editor);
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
}

// Events
form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    addTodo(text, prioritySelect.value, dueInput.value);
    input.value = "";
    dueInput.value = "";
    input.focus();
});

filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        saveTodos();
        render();
    });
});

searchInput.addEventListener("input", (e) => {
    query = e.target.value;
    saveTodos();
    render();
});

sortSelect.addEventListener("change", (e) => {
    sortKey = e.target.value;
    saveTodos();
    render();
});

projectSelect.addEventListener("change", (e) => {
    activeProject = e.target.value;
    saveTodos();
    render();
});

clearDoneBtn.addEventListener("click", clearDone);

undoBtn.addEventListener("click", undoAction);

// AppShell Events
tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        const filterKey = tab.dataset.filter;
        // Sync ARIA
        tabs.forEach(t => {
            const isActive = t === tab;
            t.setAttribute("aria-selected", isActive);
            t.setAttribute("tabindex", isActive ? "0" : "-1");
            t.classList.toggle("is-active", isActive);
        });
        const targetFilter = document.querySelector(`.filter[data-filter="${filterKey}"]`);
        if (targetFilter) targetFilter.click();
    });
});

btnSearch.addEventListener("click", () => {
    if (searchInput) {
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => searchInput.focus(), 300);
    }
});

fab.addEventListener("click", () => {
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => input.focus(), 300);
});

function toggleSheet(open) {
    bottomSheet.classList.toggle("hidden", !open);
    sheetOverlay.classList.toggle("hidden", !open);
    document.body.classList.toggle("lock-scroll", open);
    if (open) {
        setTimeout(() => btnSheetClose.focus(), 300);
    } else {
        btnSettings.focus();
    }
}

btnSettings.addEventListener("click", () => toggleSheet(true));
btnSheetClose.addEventListener("click", () => toggleSheet(false));

function toggleDrawer(open) {
    sideDrawer.classList.toggle("hidden", !open);
    drawerOverlay.classList.toggle("hidden", !open);
    document.body.classList.toggle("lock-scroll", open);
    if (open) {
        setTimeout(() => btnDrawerClose.focus(), 300);
    } else {
        btnMenu.focus();
    }
}

btnMenu.addEventListener("click", () => toggleDrawer(true));
btnDrawerClose.addEventListener("click", () => toggleDrawer(false));
drawerOverlay.addEventListener("click", () => toggleDrawer(false));

sheetOverlay.addEventListener("click", () => {
    toggleSheet(false);
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        toggleSheet(false);
        if (typeof toggleDrawer === 'function') toggleDrawer(false);
    }
});

langBtn.addEventListener("click", () => {
    lang = (lang === "ja") ? "en" : "ja";
    saveLang();
    applyI18n();
    render();
});

// Init
loadTodos();
applyI18n();
render();
