
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Trash2,
  FolderKanban,
  Pencil,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import api, { getApiErrorMessage } from "../services/api";
import { useWorkspace } from "../context/WorkspaceContext";

interface Project {
  _id: string;
  name: string;
  description?: string;
  status: string;
  dueDate?: string;
  createdAt?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export default function Projects() {
  const { activeWorkspace } = useWorkspace();

  const workspaceId = activeWorkspace?.workspace._id;
  const role = activeWorkspace?.role;

  const canManage = role === "owner" || role === "manager";

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingProject, setEditingProject] =
    useState<Project | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const fetchProjects = useCallback(async () => {
    if (!workspaceId) {
      setProjects([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/projects/${workspaceId}`, {
        params: {
          page,
          limit: 10,
          search: search.trim() || undefined,
          status: statusFilter || undefined,
        },
      });

      setProjects(response.data.projects || []);

      setPagination(
        response.data.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        }
      );
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(err, "Unable to load projects.")
      );
    } finally {
      setLoading(false);
    }
  }, [workspaceId, page, search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchProjects();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchProjects]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setDueDate("");
    setEditingProject(null);
    setShowForm(false);
  };

  const openEditForm = (project: Project) => {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description || "");
    setDueDate(
      project.dueDate
        ? new Date(project.dueDate).toISOString().slice(0, 10)
        : ""
    );
    setShowForm(true);
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!workspaceId || !canManage) return;

    try {
      setSaving(true);
      setError("");

      const projectData = {
        name,
        description,
        dueDate: dueDate || null,
      };

      if (editingProject) {
        await api.patch(
          `/projects/${workspaceId}/${editingProject._id}`,
          projectData
        );
      } else {
        await api.post(
          `/projects/${workspaceId}`,
          projectData
        );
      }

      resetForm();

      // Return to first page after creating or editing.
      setPage(1);
      await fetchProjects();
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          editingProject
            ? "Unable to update project."
            : "Unable to create project."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!workspaceId || !canManage) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this project?"
      )
    ) {
      return;
    }

    try {
      setError("");

      await api.delete(
        `/projects/${workspaceId}/${projectId}`
      );

      // Refresh current page after deletion.
      if (projects.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchProjects();
      }
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(err, "Unable to delete project.")
      );
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setPage(1);
  };

  if (!workspaceId) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        Create or select a workspace to view projects.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Projects
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage projects in {activeWorkspace?.workspace.name}.
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setEditingProject(null);
                setName("");
                setDescription("");
                setDueDate("");
                setShowForm(true);
              }
            }}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            New Project
          </button>
        )}
      </div>

      {/* CREATE / EDIT FORM */}
      {showForm && canManage && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5"
        >
          <h2 className="font-semibold text-slate-900">
            {editingProject ? "Edit Project" : "Create New Project"}
          </h2>

          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
            className="w-full rounded-lg border p-3 text-sm"
          />

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Project description"
            rows={3}
            className="w-full rounded-lg border p-3 text-sm"
          />

          <div>
            <label className="mb-1 block text-sm text-slate-600">
              Due date
            </label>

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
                : editingProject
                  ? "Save Changes"
                  : "Create Project"}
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

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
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
            placeholder="Search projects..."
            className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">All Statuses</option>
          <option value="planning">Planning</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>

        {(search || statusFilter) && (
          <button
            onClick={clearFilters}
            className="flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            <X size={16} />
            Clear
          </button>
        )}
      </div>

      {/* ERROR */}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* PROJECT LIST */}
      {loading ? (
        <p className="py-10 text-center text-slate-500">
          Loading projects...
        </p>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-12 text-center">
          <FolderKanban
            className="mx-auto text-slate-400"
            size={40}
          />

          <h3 className="mt-4 font-semibold">
            {search || statusFilter
              ? "No matching projects"
              : "No projects yet"}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {search || statusFilter
              ? "Try changing your search or filters."
              : canManage
                ? "Create your first project to get started."
                : "There are no projects in this workspace yet."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project._id}
                className="rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
                    <FolderKanban size={22} />
                  </div>

                  {canManage && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEditForm(project)}
                        title="Edit project"
                        className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Pencil size={18} />
                      </button>

                      <button
                        onClick={() => handleDelete(project._id)}
                        title="Delete project"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {project.name}
                </h3>

                <p className="mt-2 min-h-10 text-sm text-slate-500">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-4 flex items-center justify-between border-t pt-4">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium capitalize text-indigo-700">
                    {project.status}
                  </span>

                  <span className="text-xs text-slate-500">
                    {project.dueDate
                      ? new Date(project.dueDate).toLocaleDateString()
                      : "No due date"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border bg-white p-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1}
              {" - "}
              {Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )}
              {" of "}
              {pagination.total} projects
            </p>

            <div className="flex items-center gap-3">
              <button
                disabled={!pagination.hasPreviousPage || loading}
                onClick={() => setPage((current) => current - 1)}
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className="text-sm text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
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
