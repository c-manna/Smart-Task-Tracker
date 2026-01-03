// export default function Page() {
//   return (
//     <div style={{ display: 'grid', gap: 16 }}>
//       <p><strong>TODO (candidate)</strong>: Implement the task list, status filter, create/edit form, and Smart Intake UI.</p>
//       <ul>
//         <li>Call your FastAPI endpoints at <code>process.env.NEXT_PUBLIC_API_BASE</code>.</li>
//         <li>Render tasks with a simple status filter (Todo / In-Progress / Done).</li>
//         <li>Provide a form to create tasks (title + priority at minimum).</li>
//         <li>Smart Intake: paste paragraph → show suggested title + priority before save.</li>
//       </ul>
//     </div>
//   );
// }

"use client";

import { useEffect, useMemo, useState } from "react";

type Project = { id: number; name: string };
type TaskStatus = "Todo" | "In-Progress" | "Done";
type Task = {
  id: number;
  project_id: number;
  title: string;
  priority: number; // 1-3
  status: TaskStatus;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE) throw new Error("Missing NEXT_PUBLIC_API_BASE");
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return res.json();
}

export default function Page() {
  // Projects
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectName, setProjectName] = useState("Default");
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);

  // Tasks
  const [tasks, setTasks] = useState<Task[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");

  // Create task form
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<number>(2);
  const [status, setStatus] = useState<TaskStatus>("Todo");

  // Smart intake
  const [intakeText, setIntakeText] = useState("");
  const [intakeResult, setIntakeResult] = useState<{
    title: string;
    priority: number;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPriority, setEditPriority] = useState<number>(2);
  const [editStatus, setEditStatus] = useState<TaskStatus>("Todo");

  function startEdit(t: Task) {
    setEditingId(t.id);
    setEditTitle(t.title);
    setEditPriority(t.priority);
    setEditStatus(t.status);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(taskId: number) {
    if (!activeProjectId) return;
    try {
      setBusy(true);
      setError(null);

      await api<Task>(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editTitle,
          priority: editPriority,
          status: editStatus,
        }),
      });

      setEditingId(null);
      await loadTasks(activeProjectId, statusFilter);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  async function loadProjects() {
    const data = await api<Project[]>("/api/projects");
    setProjects(data);
    if (data.length && activeProjectId == null) {
      setActiveProjectId(data[0].id);
    }
  }

  async function loadTasks(projectId: number, filter: typeof statusFilter) {
    const qs = filter === "All" ? "" : `?status=${encodeURIComponent(filter)}`;
    const data = await api<Task[]>(`/api/projects/${projectId}/tasks${qs}`);
    setTasks(data);
  }

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        await loadProjects();
      } catch (e: any) {
        setError(e?.message || String(e));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      if (!activeProjectId) return;
      try {
        setError(null);
        await loadTasks(activeProjectId, statusFilter);
      } catch (e: any) {
        setError(e?.message || String(e));
      }
    })();
  }, [activeProjectId, statusFilter]);

  async function createProject() {
    try {
      setBusy(true);
      setError(null);
      const p = await api<Project>("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name: projectName }),
      });
      setProjects((prev) => [...prev, p]);
      setActiveProjectId(p.id);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  async function createTask() {
    if (!activeProjectId) return;
    try {
      setBusy(true);
      setError(null);
      await api<Task>(`/api/projects/${activeProjectId}/tasks`, {
        method: "POST",
        body: JSON.stringify({ title, priority, status }),
      });
      await loadTasks(activeProjectId, statusFilter);

      // reset form
      setTitle("");
      setPriority(2);
      setStatus("Todo");
      setIntakeResult(null);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  async function markDone(taskId: number) {
    if (!activeProjectId) return;
    try {
      setBusy(true);
      setError(null);
      await api<Task>(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Done" }),
      });
      await loadTasks(activeProjectId, statusFilter);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  async function smartIntake() {
    try {
      setBusy(true);
      setError(null);
      const r = await api<{ title: string; priority: number }>(
        "/api/ai/intake",
        {
          method: "POST",
          body: JSON.stringify({ text: intakeText }),
        }
      );
      setIntakeResult(r);
      setTitle(r.title);
      setPriority(r.priority);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        maxWidth: 900,
        margin: "32px auto",
        padding: 16,
        fontFamily: "system-ui, Arial",
      }}
    >
      <h1 style={{ marginBottom: 8 }}>Smart Task Tracker</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        Minimal scaffold: Projects + Tasks + Status filter + Fake Smart Intake.
      </p>

      {error && (
        <div
          style={{
            padding: 12,
            background: "#ffecec",
            border: "1px solid #ffb3b3",
            marginBottom: 16,
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Projects */}
      <section
        style={{
          border: "1px solid #ddd",
          borderRadius: 8,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <h2 style={{ marginTop: 0 }}>Projects</h2>

        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <label>
            Active:&nbsp;
            <select
              value={activeProjectId ?? ""}
              onChange={(e) => setActiveProjectId(Number(e.target.value))}
              disabled={!projects.length}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (#{p.id})
                </option>
              ))}
            </select>
          </label>

          <span style={{ color: "#999" }}>or create:</span>

          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Project name"
          />
          <button
            onClick={createProject}
            disabled={busy || !projectName.trim()}
          >
            Create Project
          </button>
        </div>

        <div style={{ marginTop: 8, color: "#666" }}>
          Active project:{" "}
          <strong>{activeProject ? activeProject.name : "None"}</strong>
        </div>
      </section>

      {/* Smart Intake */}
      <section
        style={{
          border: "1px solid #ddd",
          borderRadius: 8,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <h2 style={{ marginTop: 0 }}>Smart Intake (FAKE)</h2>
        <p style={{ marginTop: 0, color: "#555" }}>
          Paste a paragraph → backend suggests deterministic <code>title</code>{" "}
          + <code>priority</code> and prefills form.
        </p>

        <textarea
          value={intakeText}
          onChange={(e) => setIntakeText(e.target.value)}
          placeholder="Example: URGENT: prod is down, fix auth redirect bug today..."
          rows={4}
          style={{ width: "100%", marginBottom: 8 }}
        />
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={smartIntake} disabled={busy || !intakeText.trim()}>
            Suggest Title + Priority
          </button>
          {intakeResult && (
            <div style={{ color: "#333" }}>
              Suggestion → <strong>{intakeResult.title}</strong> (priority{" "}
              <strong>{intakeResult.priority}</strong>)
            </div>
          )}
        </div>
      </section>

      {/* Create Task */}
      <section
        style={{
          border: "1px solid #ddd",
          borderRadius: 8,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <h2 style={{ marginTop: 0 }}>Create Task</h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 140px 160px 140px",
            gap: 8,
          }}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
          >
            <option value={1}>1 (High)</option>
            <option value={2}>2 (Medium)</option>
            <option value={3}>3 (Low)</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
          >
            <option value="Todo">Todo</option>
            <option value="In-Progress">In-Progress</option>
            <option value="Done">Done</option>
          </select>
          <button
            onClick={createTask}
            disabled={busy || !activeProjectId || !title.trim()}
          >
            Add Task
          </button>
        </div>
      </section>

      {/* Task List */}
      <section
        style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0 }}>Tasks</h2>

          <label>
            Filter:&nbsp;
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="All">All</option>
              <option value="Todo">Todo</option>
              <option value="In-Progress">In-Progress</option>
              <option value="Done">Done</option>
            </select>
          </label>
        </div>

        <div style={{ marginTop: 12 }}>
          {!activeProjectId && (
            <div style={{ color: "#666" }}>Create/select a project first.</div>
          )}

          {!!activeProjectId && tasks.length === 0 && (
            <div style={{ color: "#666" }}>No tasks found for this filter.</div>
          )}

          {tasks.map((t) => {
            const isEditing = editingId === t.id;

            return (
              <div
                key={t.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 120px 160px 220px",
                  gap: 8,
                  padding: 10,
                  borderBottom: "1px solid #eee",
                  alignItems: "center",
                }}
              >
                <div>
                  {!isEditing ? (
                    <>
                      <div style={{ fontWeight: 600 }}>{t.title}</div>
                      <div style={{ color: "#777", fontSize: 12 }}>
                        Task #{t.id} • Project #{t.project_id}
                      </div>
                    </>
                  ) : (
                    <>
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        style={{ width: "100%" }}
                      />
                      <div style={{ color: "#777", fontSize: 12 }}>
                        Editing Task #{t.id}
                      </div>
                    </>
                  )}
                </div>

                <div>
                  {!isEditing ? (
                    <>Priority: {t.priority}</>
                  ) : (
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(Number(e.target.value))}
                    >
                      <option value={1}>1 (High)</option>
                      <option value={2}>2 (Medium)</option>
                      <option value={3}>3 (Low)</option>
                    </select>
                  )}
                </div>

                <div>
                  {!isEditing ? (
                    <>Status: {t.status}</>
                  ) : (
                    <select
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as TaskStatus)
                      }
                    >
                      <option value="Todo">Todo</option>
                      <option value="In-Progress">In-Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    justifyContent: "flex-end",
                  }}
                >
                  {!isEditing ? (
                    <>
                      <button onClick={() => startEdit(t)} disabled={busy}>
                        Edit
                      </button>
                      <button
                        onClick={() => markDone(t.id)}
                        disabled={busy || t.status === "Done"}
                      >
                        Mark Done
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => saveEdit(t.id)}
                        disabled={busy || !editTitle.trim()}
                      >
                        Save
                      </button>
                      <button onClick={cancelEdit} disabled={busy}>
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer style={{ marginTop: 24, color: "#777", fontSize: 12 }}>
        API base: <code>{API_BASE || "(missing env)"}</code>
      </footer>
    </div>
  );
}
