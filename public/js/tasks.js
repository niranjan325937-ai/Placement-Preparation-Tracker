/**
 * tasks.js
 * --------
 * Daily Task Manager with quick add, Today/Upcoming/Completed/All tabs,
 * priority tags, category filtering, edit modal, and completion tracking.
 */

import {
  getCollection,
  initUserSession,
  addItem,
  updateItem,
  deleteItem,
  getUser,
  getEffectiveStreak
} from "./store.js";
import { requireAuth } from "./auth.js";
import { getRelativeDate } from "../data/sample-data.js";
import {
  initAppShell,
  updateShellUser,
  ICONS,
  escapeHtml,
  openModal,
  closeModal,
  showToast,
  priorityBadge
} from "./ui.js";

initAppShell({
  pageId: "tasks",
  title: "Daily Task Manager",
  subtitle: "Break your placement goal into focused daily actions"
});

const today = getRelativeDate(0);
document.getElementById("quickDate").value = today;

let activeTab = "Today";
let currentTasks = [];
let currentUser = { dailyGoal: 4, streak: 0 };

const statsEl = document.getElementById("taskStats");
const tabsEl = document.getElementById("taskTabs");
const listEl = document.getElementById("tasksList");
const emptyEl = document.getElementById("tasksEmptyState");

function formatDueDate(dateStr) {
  if (!dateStr) return "No date";
  if (dateStr === today) return "Today";
  if (dateStr === getRelativeDate(1)) return "Tomorrow";
  if (dateStr === getRelativeDate(-1)) return "Yesterday";
  return dateStr;
}

function renderStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const todayTasks = tasks.filter((t) => t.dueDate === today);
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const highPending = tasks.filter((t) => !t.completed && t.priority === "High").length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const user = currentUser || { dailyGoal: 4, streak: 0 };

  statsEl.innerHTML = `
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Completion Rate</span><span class="stat-icon success">${ICONS.tasks}</span></div>
      <div class="stat-value">${pct}%</div>
      <div class="progress-track"><div class="progress-fill success" style="width:${pct}%"></div></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Today's Progress</span><span class="stat-icon">${ICONS.target}</span></div>
      <div class="stat-value">${todayDone} <span class="text-muted text-sm">/ ${todayTasks.length}</span></div>
      <div class="stat-foot"><span>Daily goal: ${Number(user.dailyGoal) || 4} tasks</span></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">High Priority Left</span><span class="stat-icon danger">${ICONS.flame}</span></div>
      <div class="stat-value">${highPending}</div>
      <div class="stat-foot"><span>Focus on these first</span></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Study Streak</span><span class="stat-icon warning">${ICONS.sparkles}</span></div>
      <div class="stat-value">${getEffectiveStreak(user)} <span class="text-muted text-sm">days</span></div>
      <div class="stat-foot"><span>Keep checking off tasks!</span></div>
    </article>
  `;
}

function renderTabs(tasks) {
  const counts = {
    Today: tasks.filter((t) => t.dueDate === today).length,
    Upcoming: tasks.filter((t) => t.dueDate > today && !t.completed).length,
    Completed: tasks.filter((t) => t.completed).length,
    All: tasks.length
  };

  tabsEl.innerHTML = Object.keys(counts)
    .map(
      (tab) => `<button type="button" class="tab-btn ${activeTab === tab ? "active" : ""}" data-tab="${tab}">
        ${tab} <span class="tab-count">${counts[tab]}</span>
      </button>`
    )
    .join("");
}

function renderList() {
  const tasks = currentTasks;
  renderStats(tasks);
  renderTabs(tasks);

  const catFilter = document.getElementById("taskCategoryFilter").value;
  const priorityOrder = { High: 0, Medium: 1, Low: 2 };

  const filtered = tasks
    .filter((t) => {
      const matchTab =
        activeTab === "All" ||
        (activeTab === "Today" && t.dueDate === today) ||
        (activeTab === "Upcoming" && t.dueDate > today && !t.completed) ||
        (activeTab === "Completed" && t.completed);
      const matchCat = catFilter === "All" || t.category === catFilter;
      return matchTab && matchCat;
    })
    .sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      return (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1);
    });

  if (!filtered.length) {
    listEl.innerHTML = "";
    emptyEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS.tasks}</div>
        <h3>No tasks in "${escapeHtml(activeTab)}"</h3>
        <p>Add a new goal using the Quick Add bar above.</p>
      </div>`;
    return;
  }

  emptyEl.innerHTML = "";
  listEl.innerHTML = filtered
    .map(
      (task) => `
      <div class="list-row">
        <button
          type="button"
          class="check-btn ${task.completed ? "checked" : ""}"
          data-toggle="${escapeHtml(task.id)}"
          aria-label="Toggle complete"
        >${ICONS.check}</button>

        <div class="list-row-body">
          <div class="list-row-title ${task.completed ? "completed" : ""}">${escapeHtml(task.title)}</div>
          <div class="list-row-meta">
            <span class="badge badge-neutral">${escapeHtml(task.category)}</span>
            <span class="badge ${priorityBadge(task.priority)}">${escapeHtml(task.priority)}</span>
            <span class="${task.dueDate < today && !task.completed ? "text-danger fw-600" : ""}">Due: ${escapeHtml(formatDueDate(task.dueDate))}</span>
          </div>
        </div>

        <div class="row-actions">
          <button type="button" class="icon-btn sm" data-edit="${escapeHtml(task.id)}" aria-label="Edit">${ICONS.edit}</button>
          <button type="button" class="icon-btn sm danger" data-delete="${escapeHtml(task.id)}" aria-label="Delete">${ICONS.trash}</button>
        </div>
      </div>`
    )
    .join("");
}

document.getElementById("quickTaskForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const titleInput = document.getElementById("quickTitle");
  const title = titleInput.value.trim();
  if (!title) return;

  const dueDate = document.getElementById("quickDate").value || today;
  if (submitBtn) submitBtn.disabled = true;
  try {
    await addItem("dailyTasks", {
      title,
      category: document.getElementById("quickCategory").value,
      priority: document.getElementById("quickPriority").value,
      dueDate,
      completed: false
    });

    currentTasks = await getCollection("dailyTasks");
    titleInput.value = "";
    if (dueDate === today) activeTab = "Today";
    else if (dueDate > today) activeTab = "Upcoming";
    showToast("Task added to your planner!", "success");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not add task.", "danger");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

tabsEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-tab]");
  if (!btn) return;
  activeTab = btn.getAttribute("data-tab");
  renderList();
});

document.getElementById("taskCategoryFilter").addEventListener("change", renderList);

listEl.addEventListener("click", async (event) => {
  const toggleBtn = event.target.closest("[data-toggle]");
  if (toggleBtn) {
    const id = toggleBtn.getAttribute("data-toggle");
    const task = currentTasks.find((t) => t.id === id);
    if (!task) return;
    toggleBtn.disabled = true;
    try {
      await updateItem("dailyTasks", id, { completed: !task.completed });
      const [tasks, profile] = await Promise.all([
        getCollection("dailyTasks"),
        getUser()
      ]);
      currentTasks = tasks;
      currentUser = profile;
      showToast(task.completed ? "Task reopened." : "Task completed!", "success");
      renderList();
    } catch (error) {
      showToast(error?.message || "Could not update task.", "danger");
    } finally {
      toggleBtn.disabled = false;
    }
    return;
  }

  const editBtn = event.target.closest("[data-edit]");
  if (editBtn) {
    const task = currentTasks.find((t) => t.id === editBtn.getAttribute("data-edit"));
    if (!task) return;
    document.getElementById("editTaskId").value = task.id;
    document.getElementById("editTaskTitle").value = task.title;
    document.getElementById("editTaskCategory").value = task.category;
    document.getElementById("editTaskPriority").value = task.priority;
    document.getElementById("editTaskDate").value = task.dueDate || today;
    openModal("taskModal");
    return;
  }

  const delBtn = event.target.closest("[data-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-delete");
    const task = currentTasks.find((t) => t.id === id);
    const label = task?.title ? `"${task.title}"` : "this task";
    if (!window.confirm(`Delete ${label}?\n\nThis will permanently remove it from your account.`)) {
      return;
    }
    delBtn.disabled = true;
    try {
      await deleteItem("dailyTasks", id);
      currentTasks = await getCollection("dailyTasks");
      showToast("Task deleted.", "warning");
      renderList();
    } catch (error) {
      delBtn.disabled = false;
      showToast(error?.message || "Could not delete task.", "danger");
    }
  }
});

document.getElementById("taskEditForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const id = document.getElementById("editTaskId").value;
  if (submitBtn) submitBtn.disabled = true;
  try {
    await updateItem("dailyTasks", id, {
      title: document.getElementById("editTaskTitle").value.trim(),
      category: document.getElementById("editTaskCategory").value,
      priority: document.getElementById("editTaskPriority").value,
      dueDate: document.getElementById("editTaskDate").value
    });
    currentTasks = await getCollection("dailyTasks");
    closeModal("taskModal");
    showToast("Task updated.", "success");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not update task.", "danger");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

async function initTasksPage() {
  try {
    const authUser = await requireAuth();
    const profile = await initUserSession(authUser);
    currentUser = profile;
    updateShellUser(profile);
    currentTasks = await getCollection("dailyTasks");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not load daily tasks.", "danger");
  }
}

initTasksPage();
