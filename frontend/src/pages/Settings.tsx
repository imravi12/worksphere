import { Shield, User as UserIcon, Building2, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

const rolePermissions: Record<"owner" | "manager" | "employee", string[]> = {
  owner: [
    "Create and manage workspaces",
    "Invite managers and employees",
    "Create, edit, and delete projects and tasks",
    "Assign tasks and track workspace activity",
  ],
  manager: [
    "Invite managers and employees to the workspace",
    "Create, edit, and delete projects and tasks",
    "Assign tasks across workspace members",
    "View workspace analytics and activity logs",
  ],
  employee: [
    "View workspace projects and recent activity",
    "View tasks assigned to you",
    "Update the status of your assigned tasks",
  ],
};

export default function Settings() {
  const { user } = useAuth();
  const { activeWorkspace, workspaces } = useWorkspace();
  const role = activeWorkspace?.role;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your account details, active workspace, and role permissions.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
              <UserIcon size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">Account Profile</h2>
              <p className="text-xs text-slate-500">
                Authenticated via HttpOnly JWT session
              </p>
            </div>
          </div>

          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Full Name
              </dt>
              <dd className="mt-1 font-medium text-slate-900">
                {user?.name || "—"}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Email Address
              </dt>
              <dd className="mt-1 font-medium text-slate-900">
                {user?.email || "—"}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Workspaces Joined
              </dt>
              <dd className="mt-1 font-medium text-slate-900">
                {workspaces.length}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border bg-white p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
              <Building2 size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">
                Active Workspace &amp; Role
              </h2>
              <p className="text-xs text-slate-500">
                Multi-tenant RBAC permissions
              </p>
            </div>
          </div>

          {activeWorkspace ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Workspace Name
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {activeWorkspace.workspace.name}
                </p>
                {activeWorkspace.workspace.description && (
                  <p className="mt-1 text-sm text-slate-500">
                    {activeWorkspace.workspace.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
                  <Shield size={13} />
                  {role}
                </span>
              </div>

              {role && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                    Permissions
                  </p>
                  <ul className="space-y-2">
                    {rolePermissions[role].map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-sm text-slate-600"
                      >
                        <CheckCircle2
                          size={16}
                          className="mt-0.5 shrink-0 text-green-600"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Select or create a workspace above to view workspace settings.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
