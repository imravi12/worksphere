
import { useEffect, useState, type FormEvent } from "react";
import { Users, UserPlus, Mail, Shield } from "lucide-react";
import api from "../services/api";
import { useWorkspace } from "../context/WorkspaceContext";

interface Member {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
  };
  role: "owner" | "manager" | "employee";
}

export default function Team() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.workspace._id;

  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"manager" | "employee">("employee");

  const fetchMembers = async () => {
    if (!workspaceId) {
      setMembers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/workspaces/${workspaceId}/members`
      );

      setMembers(response.data.members || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to load team members."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMembers();
  }, [workspaceId]);

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();

    if (!workspaceId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.post(`/workspaces/${workspaceId}/members`, {
        email: email.trim(),
        role,
      });

      setEmail("");
      setSuccess("Team member added successfully.");

      await fetchMembers();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to add team member."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!workspaceId) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        Create or select a workspace to manage your team.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team Members</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage members of {activeWorkspace?.workspace.name}.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 lg:col-span-1">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
              <UserPlus size={22} />
            </div>
            <div>
              <h2 className="font-semibold">Add Team Member</h2>
              <p className="text-xs text-slate-500">
                Invite an existing WorkSphere user
              </p>
            </div>
          </div>

          <form onSubmit={handleAddMember} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member@example.com"
                className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Workspace Role
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "manager" | "employee")
                }
                className="w-full rounded-lg border border-slate-300 p-3 text-sm"
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
              </select>
            </div>

            <button
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <UserPlus size={17} />
              {saving ? "Adding..." : "Add Member"}
            </button>
          </form>

          <p className="mt-4 text-xs text-slate-500">
            The user must already have a WorkSphere account.
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Workspace Members
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                People working in this workspace
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700">
              <Users size={17} />
              {members.length}
            </div>
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          {loading ? (
            <p className="py-10 text-center text-slate-500">
              Loading team members...
            </p>
          ) : members.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="mx-auto text-slate-300" size={40} />
              <p className="mt-3 text-sm text-slate-500">
                No team members found.
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {members.map((member) => (
                <div
                  key={member._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                      {member.user?.name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {member.user?.name || "Unknown User"}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                        <Mail size={13} />
                        {member.user?.email || "No email"}
                      </p>
                    </div>
                  </div>

                  <span className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium capitalize text-slate-700">
                    <Shield size={13} />
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
