
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  CalendarDays,
  FolderKanban,
  Pencil,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import api, { getApiErrorMessage } from "../services/api";
import { useWorkspace } from "../context/WorkspaceContext";

type TaskStatus = "todo" | "in-progress" | "done";
type Priority = "low" | "medium" | "high";

interface Project {
  _id: string;
  name: string;
}

interface WorkspaceMember {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
  };
  role: "owner" | "manager" | "employee";
}

interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string;
  project?: {
    _id?: string;
    name: string;
  };
  assignedTo?: {
    _id: string;
    name: string;
    email: string;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

const columns: { id: TaskStatus; title: string }[] = [
  { id: "todo", title: "To Do" },
  { id: "in-progress", title: "In Progress" },
  { id: "done", title: "Done" },
];

const priorityStyles: Record<Priority, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

const initialPagination: Pagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

export default function Tasks() {
  const { activeWorkspace } = useWorkspace();
  const [searchParams] = useSearchParams();

  const workspaceId = activeWorkspace?.workspace._id;
  const role = activeWorkspace?.role;
  const canManage = role === "owner" || role === "manager";

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Search, filters and pagination
  const urlSearch = searchParams.get("search") || "";
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [search, setSearch] = useState(urlSearch);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [page, setPage] = useState(1);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearch(urlSearch);
    setPage(1);
  }
  const [pagination, setPagination] =
    useState<Pagination>(initialPagination);

  // Task form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [assignedTo, setAssignedTo] = useState("");

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setProjectId("");
    setPriority("medium");
    setDueDate("");
    setAssignedTo("");
    setEditingTask(null);
    setShowForm(false);
  };

  const fetchData = useCallback(async () => {
    if (!workspaceId) {
      setTasks([]);
      setProjects([]);
      setMembers([]);
      setPagination(initialPagination);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const taskParams = {
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        projectId: projectFilter || undefined,
        assignedTo:
          canManage && assigneeFilter ? assigneeFilter : undefined,
      };

      const [taskResponse, projectResponse] = await Promise.all([
        api.get(`/tasks/${workspaceId}`, { params: taskParams }),
        api.get(`/projects/${workspaceId}`, {
          params: { page: 1, limit: 100 },
        }),
      ]);

      setTasks(taskResponse.data.tasks || []);
      setProjects(projectResponse.data.projects || []);

      if (taskResponse.data.pagination) {
        setPagination(taskResponse.data.pagination);
      } else {
        const fallbackTotal = taskResponse.data.tasks?.length || 0;
        setPagination({
          page,
          limit: 10,
          total: fallbackTotal,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: page > 1,
        });
      }

      if (canManage) {
        const memberResponse = await api.get(
          `/workspaces/${workspaceId}/members`
        );
        setMembers(memberResponse.data.members || []);
      } else {
        setMembers([]);
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to load tasks."));
    } finally {
      setLoading(false);
    }
  }, [
    workspaceId,
    canManage,
    page,
    search,
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchData]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setProjectFilter("");
    setAssigneeFilter("");
    setPage(1);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || "");
    setProjectId(task.project?._id || "");
    setPriority(task.priority);
    setDueDate(
      task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ""
    );
    setAssignedTo(task.assignedTo?._id || "");
    setShowForm(true);
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!workspaceId || !canManage) return;

    try {
      setSaving(true);
      setError("");

      const payload = {
        title,
        description,
        projectId,
        priority,
        dueDate: dueDate || null,
        assignedTo: assignedTo || null,
      };

      if (editingTask) {
        await api.patch(
          `/tasks/${workspaceId}/${editingTask._id}`,
          payload
        );
      } else {
        await api.post(`/tasks/${workspaceId}`, payload);
      }

      resetForm();

      if (page !== 1) {
        setPage(1);
      } else {
        await fetchData();
      }
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          editingTask ? "Unable to update task." : "Unable to create task."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    taskId: string,
    status: TaskStatus
  ) => {
    if (!workspaceId) return;

    const previousTasks = tasks;

    setTasks((current) =>
      current.map((task) =>
        task._id === taskId ? { ...task, status } : task
      )
    );

    try {
      await api.patch(`/tasks/${workspaceId}/${taskId}`, { status });
    } catch (err: unknown) {
      setTasks(previousTasks);
      setError(getApiErrorMessage(err, "Unable to update task status."));
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!workspaceId || !canManage) return;

    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await api.delete(`/tasks/${workspaceId}/${taskId}`);

      if (tasks.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchData();
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to delete task."));
    }
  };

  if (!workspaceId) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        Create or select a workspace to manage tasks.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            {canManage
              ? `Manage tasks in ${activeWorkspace?.workspace.name}.`
              : "View and update your assigned tasks."}
          </p>
        </div>

        {canManage && (
          <button
            onClick={openCreateForm}
            disabled={projects.length === 0}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            New Task
          </button>
        )}
      </div>

      {projects.length === 0 && canManage && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          Create a project before adding tasks.
        </p>
      )}

      {/* Create / Edit form */}
      {showForm && canManage && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              {editingTask ? "Edit Task" : "Create New Task"}
            </h2>

            <button
              type="button"
              onClick={resetForm}
              className="text-slate-400 hover:text-slate-700"
            >
              <X size={20} />
            </button>
          </div>

          <input
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full rounded-lg border p-3 text-sm"
          />

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Task description"
            rows={3}
            className="w-full rounded-lg border p-3 text-sm"
          />

          <select
            required
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full rounded-lg border p-3 text-sm"
          >
            <option value="">Select project</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>

          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className="w-full rounded-lg border p-3 text-sm"
          >
            <option value="">Unassigned</option>
            {members
              .filter((member) => member.role !== "owner")
              .map((member) => (
                <option key={member.user._id} value={member.user._id}>
                  {member.user.name} ({member.role})
                </option>
              ))}
          </select>

          <div className="grid gap-4 sm:grid-cols-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="rounded-lg border p-3 text-sm"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>

            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-lg border p-3 text-sm"
            />
          </div>

          <div className="flex gap-3">
            <button
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm text-white disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingTask
                  ? "Save Changes"
                  : "Create Task"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border px-5 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search and filters */}
      <div className="space-y-4 rounded-xl border bg-white p-4">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search tasks by title or description..."
            className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border p-2.5 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border p-2.5 text-sm"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <select
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border p-2.5 text-sm"
          >
            <option value="">All Projects</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>

          {canManage && (
            <select
              value={assigneeFilter}
              onChange={(e) => {
                setAssigneeFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border p-2.5 text-sm"
            >
              <option value="">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {members.map((member) => (
                <option key={member.user._id} value={member.user._id}>
                  {member.user.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {pagination.total} task{pagination.total === 1 ? "" : "s"} found
          </p>

          <button
            onClick={clearFilters}
            className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            <X size={15} />
            Clear filters
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Kanban board */}
      {loading ? (
        <p className="py-10 text-center text-slate-500">
          Loading tasks...
        </p>
      ) : (
        <>
          <div className="grid min-w-0 gap-5 lg:grid-cols-3">
            {columns.map((column) => {
              const columnTasks = tasks.filter(
                (task) => task.status === column.id
              );

              return (
                <section
                  key={column.id}
                  className="min-w-0 rounded-xl bg-slate-100 p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-800">
                      {column.title}
                    </h2>

                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                      {columnTasks.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {columnTasks.map((task) => (
                      <article
                        key={task._id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-slate-900">
                            {task.title}
                          </h3>

                          {canManage && (
                            <div className="flex shrink-0 items-center gap-3">
                              <button
                                type="button"
                                onClick={() => openEditForm(task)}
                                title="Edit task"
                                aria-label={`Edit task ${task.title}`}
                                className="text-slate-400 hover:text-indigo-600"
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(task._id)}
                                title="Delete task"
                                aria-label={`Delete task ${task.title}`}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="mt-2 text-sm text-slate-500">
                          {task.description || "No description"}
                        </p>

                        {task.project?.name && (
                          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                            <FolderKanban size={14} />
                            {task.project.name}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${priorityStyles[task.priority]}`}
                          >
                            {task.priority}
                          </span>

                          {task.dueDate && (
                            <span className="flex items-center gap-1 text-xs text-slate-500">
                              <CalendarDays size={13} />
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 border-t pt-3">
                          <label
                            htmlFor={`status-${task._id}`}
                            className="mb-1 block text-xs text-slate-500"
                          >
                            Update status
                          </label>

                          <select
                            id={`status-${task._id}`}
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(
                                task._id,
                                e.target.value as TaskStatus
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 p-2 text-sm"
                          >
                            <option value="todo">To Do</option>
                            <option value="in-progress">In Progress</option>
                            <option value="done">Done</option>
                          </select>
                        </div>

                        <p className="mt-3 text-xs text-slate-500">
                          Assigned to: {task.assignedTo?.name || "Unassigned"}
                        </p>
                      </article>
                    ))}

                    {columnTasks.length === 0 && (
                      <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
                        No tasks here
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
              <span className="ml-2">
                ({pagination.total} total tasks)
              </span>
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage || loading}
                onClick={() => setPage((current) => current - 1)}
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => setPage((current) => current + 1)}
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
