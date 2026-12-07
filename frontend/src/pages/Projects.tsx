import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2, FolderKanban } from "lucide-react";
import api from "../services/api";
import { useWorkspace } from "../context/WorkspaceContext";

interface Project {
  _id: string;
  name: string;
  description?: string;
  status: string;
  dueDate?: string;
  createdAt?: string;
}

export default function Projects() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.workspace._id;

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");

  const fetchProjects = async () => {
    if (!workspaceId) {
      setProjects([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/projects/${workspaceId}`);
      setProjects(response.data.projects || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProjects();
  }, [workspaceId]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();

    if (!workspaceId) return;

    try {
      setSaving(true);
      setError("");

      await api.post(`/projects/${workspaceId}`, {
        name,
        description,
        ...(dueDate && { dueDate }),
      });

      setName("");
      setDescription("");
      setDueDate("");
      setShowForm(false);

      await fetchProjects();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to create project."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!workspaceId) return;

    if (!window.confirm("Are you sure you want to delete this project?")) {
      return;
    }

    try {
      await api.delete(`/projects/${workspaceId}/${projectId}`);
      setProjects((current) =>
        current.filter((project) => project._id !== projectId)
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to delete project."
      );
    }
  };

  if (!workspaceId) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        Create or select a workspace to manage projects.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage projects in {activeWorkspace?.workspace.name}.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          New Project
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border bg-white p-5"
        >
          <h2 className="font-semibold text-slate-900">
            Create New Project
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
              {saving ? "Creating..." : "Create Project"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border px-5 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-10 text-center text-slate-500">
          Loading projects...
        </p>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-12 text-center">
          <FolderKanban className="mx-auto text-slate-400" size={40} />
          <h3 className="mt-4 font-semibold">No projects yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Create your first project to get started.
          </p>
        </div>
      ) : (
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

                <button
                  onClick={() => handleDelete(project._id)}
                  title="Delete project"
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={18} />
                </button>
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
      )}
    </div>
  );
}