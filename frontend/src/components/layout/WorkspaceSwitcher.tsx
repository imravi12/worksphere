import { useState, type FormEvent } from "react";
import { useWorkspace } from "../../context/WorkspaceContext";
import { getApiErrorMessage } from "../../services/api";

export default function WorkspaceSwitcher() {
  const {
    workspaces,
    activeWorkspace,
    loading,
    selectWorkspace,
    createWorkspace,
  } = useWorkspace();

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      await createWorkspace(name, description);
      setName("");
      setDescription("");
      setShowForm(false);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(err, "Could not create workspace.")
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading workspaces...</p>;
  }

  return (
    <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-semibold text-slate-700">
          Workspace
        </label>

        {workspaces.length > 0 ? (
          <select
            value={activeWorkspace?.workspace._id || ""}
            onChange={(e) => selectWorkspace(e.target.value)}
            className="min-w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {workspaces.map((entry) => (
              <option
                key={entry.workspace._id}
                value={entry.workspace._id}
              >
                {entry.workspace.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-sm text-slate-500">
            No workspace created yet
          </span>
        )}

        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          {showForm ? "Cancel" : "+ New Workspace"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Workspace name"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-60 sm:col-span-2"
          >
            {saving ? "Creating..." : "Create Workspace"}
          </button>

          {error && (
            <p className="text-sm text-red-600 sm:col-span-2">{error}</p>
          )}
        </form>
      )}
    </section>
  );
}