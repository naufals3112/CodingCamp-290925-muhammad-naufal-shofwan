const KEY = "mintodo.light.v2";

const read = () => JSON.parse(localStorage.getItem(KEY) || "[]");
const write = (data) => localStorage.setItem(KEY, JSON.stringify(data));

let todos = read();
let currentFilter = "all";

const form = document.getElementById("form");
const titleEl = document.getElementById("title");
const dueDateEl = document.getElementById("dueDate");
const errorEl = document.getElementById("error");
const listEl = document.getElementById("list");
const filterEl = document.getElementById("filter");
const clearAllBtn = document.getElementById("clearAll");

(function setMinDate() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  dueDateEl.min = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
})();

const pad = (n) => String(n).padStart(2, "0");

const nowRoundedISO = () => {
  const d = new Date();
  d.setSeconds(0, 0);
  return d.toISOString();
};

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const nowLocalHHMM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const combineLocal = (dateStr, hhmm) =>
  new Date(`${dateStr}T${hhmm}:00`).toISOString();

const isOverdue = (t) => !t.done && t.dueISO < nowRoundedISO();
const statusOf = (t) => (t.done ? "done" : isOverdue(t) ? "overdue" : "pending");

const fmt = (iso) => {
  const d = new Date(iso);
  return d.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const gid = () => (crypto.randomUUID?.() || String(Date.now() + Math.random()));

const err = (m) => (errorEl.textContent = m);
const clearErr = () => (errorEl.textContent = "");

function render() {
  write(todos);

  const view = todos.filter((t) =>
    currentFilter === "all" ? true : statusOf(t) === currentFilter
  );

  listEl.innerHTML = "";

  if (view.length === 0) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent = "No task found";
    listEl.appendChild(e);
    return;
  }

  for (const t of view) {
    const item = document.createElement("div");
    item.className = `item ${statusOf(t)}`;

    const bullet = document.createElement("div");
    bullet.className = "bullet";
    bullet.setAttribute("aria-hidden", "true");
    item.appendChild(bullet);

    if (t.editing) {
      const inline = document.createElement("div");
      inline.className = "inline";

      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.className = "input";
      titleInput.value = t.title;
      titleInput.maxLength = 100;
      titleInput.placeholder = "Task";

      inline.appendChild(titleInput);
      item.appendChild(inline);

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = fmt(t.dueISO);
      item.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "actions";

      const save = document.createElement("button");
      save.className = "icon-btn done";
      save.title = "Save";
      save.innerHTML = `<span class="ic ic-check" aria-hidden="true"></span>`;
      save.addEventListener("click", () => {
        const nt = titleInput.value.trim();
        if (!nt) return err("Task title cannot be empty.");

        const newISO = combineLocal(todayLocal(), nowLocalHHMM());
        if (newISO < nowRoundedISO()) return err("Due time cannot be in the past.");

        t.title = nt;
        t.dueISO = newISO;
        t.editing = false;
        clearErr();
        render();
      });

      const cancel = document.createElement("button");
      cancel.className = "icon-btn danger";
      cancel.title = "Cancel";
      cancel.innerHTML = `<span class="ic ic-x" aria-hidden="true"></span>`;
      cancel.addEventListener("click", () => {
        t.editing = false;
        clearErr();
        render();
      });

      actions.append(save, cancel);
      item.appendChild(actions);
    } else {
      const title = document.createElement("div");
      title.className = `title ${t.done ? "muted" : ""}`;
      title.textContent = t.title;
      item.appendChild(title);

      const meta = document.createElement("div");
      meta.className = "meta";

      const due = document.createElement("span");
      due.textContent = fmt(t.dueISO);

      const badge = document.createElement("span");
      badge.className = `badge ${statusOf(t)}`;
      badge.textContent = statusOf(t).replace(/^./, (c) => c.toUpperCase());

      meta.append(due, badge);
      item.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "actions";

      const done = document.createElement("button");
      done.className = "icon-btn done";
      done.title = t.done ? "Completed" : "Mark as Done (cannot undo)";
      done.innerHTML = `<span class="ic ic-check" aria-hidden="true"></span>`;
      done.disabled = t.done;
      done.addEventListener("click", () => {
        if (t.done) return;
        t.done = true;
        render();
      });

      const edit = document.createElement("button");
      edit.className = "icon-btn warn";
      edit.title = t.done ? "Cannot edit completed task" : "Edit task";
      edit.innerHTML = `<span class="ic ic-edit" aria-hidden="true"></span>`;
      edit.disabled = t.done;
      edit.addEventListener("click", () => {
        t.editing = true;
        render();
      });

      const del = document.createElement("button");
      del.className = "icon-btn danger";
      del.title = "Delete task";
      del.innerHTML = `<span class="ic ic-trash" aria-hidden="true"></span>`;
      del.addEventListener("click", () => {
        if (!confirm("Delete this task?")) return;
        todos = todos.filter((x) => x.id !== t.id);
        render();
      });

      actions.append(done, edit, del);
      item.appendChild(actions);
    }

    listEl.appendChild(item);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearErr();

  const title = titleEl.value.trim();
  const d = dueDateEl.value;

  if (!title) return err("Please enter a task.");
  if (!d) return err("Please pick a date.");

  const dueISO = combineLocal(d, nowLocalHHMM());
  if (dueISO < nowRoundedISO()) return err("Due time cannot be in the past.");

  const t = {
    id: gid(),
    title,
    dueISO,
    done: false,
    createdAt: Date.now(),
  };

  todos.unshift(t);
  form.reset();
  render();
});

filterEl.addEventListener("change", () => {
  currentFilter = filterEl.value;
  render();
});

clearAllBtn.addEventListener("click", () => {
  if (todos.length === 0) return;
  if (!confirm("Delete ALL tasks?")) return;
  todos = [];
  render();
});

render();
