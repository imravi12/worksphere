
import { useEffect, useState, type FormEvent } from "react";
import {
  Activity as ActivityIcon,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
} from "lucide-react";
import api, { getApiErrorMessage } from "../services/api";
import { useWorkspace } from "../context/WorkspaceContext";

interface ActivityItem {
  _id: string;
  action: string;
  description: string;
  createdAt: string;
  actor?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  targetUser?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  project?: {
    _id: string;
    name: string;
  } | null;
  task?: {
    _id: string;
    title: string;
  } | null;
}

interface Pagination {
  page: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

const actionOptions = [
  { value: "", label: "All activities" },
  { value: "task_created", label: "Task created" },
  { value: "task_updated", label: "Task updated" },
  { value: "task_assigned", label: "Task assigned" },
  { value: "task_unassigned", label: "Task unassigned" },
  { value: "task_status_changed", label: "Status changed" },
  { value: "task_deleted", label: "Task deleted" },
  { value: "project_created", label: "Project created" },
  { value: "project_updated", label: "Project updated" },
  { value: "project_deleted", label: "Project deleted" },
  { value: "member_added", label: "Member added" },
];

const actionStyles: Record<string, string> = {
  task_created: "bg-blue-100 text-blue-700",
  task_updated: "bg-indigo-100 text-indigo-700",
  task_assigned: "bg-purple-100 text-purple-700",
  task_unassigned: "bg-slate-100 text-slate-700",
  task_status_changed: "bg-green-100 text-green-700",
  task_deleted: "bg-red-100 text-red-700",
  project_created: "bg-blue-100 text-blue-700",
  project_updated: "bg-indigo-100 text-indigo-700",
  project_deleted: "bg-red-100 text-red-700",
  member_added: "bg-amber-100 text-amber-700",
};

const formatAction = (action: string) =>
  action.replace(/_/g, " ");

export default function Activity() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.workspace._id;

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchActivities = async () => {
      if (!workspaceId) {
        if (!cancelled) {
          setActivities([]);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          `/activities/${workspaceId}`,
          {
            params: {
              page,
              limit: 10,
              ...(action && { action }),
              ...(search && { search }),
            },
          }
        );

        if (cancelled) return;
        setActivities(response.data.activities || []);
        setPagination(response.data.pagination);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            getApiErrorMessage(err, "Unable to load activity history.")
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void fetchActivities();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [workspaceId, page, action, search]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleActionChange = (value: string) => {
    setAction(value);
    setPage(1);
  };

  if (!workspaceId) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        Select a workspace to view its activity.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <ActivityIcon size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Activity
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track what's happening in {activeWorkspace?.workspace.name}.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search activity..."
              className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Search
          </button>
        </form>

        <div className="relative sm:w-56">
          <Filter
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <select
            value={action}
            onChange={(e) => handleActionChange(e.target.value)}
            className="w-full rounded-lg border py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          >
            {actionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <section className="rounded-xl border bg-white p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">
            Workspace Timeline
          </h2>
          <span className="text-xs text-slate-500">
            {pagination.total} activities
          </span>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading activity...
          </p>
        ) : activities.length === 0 ? (
          <div className="py-12 text-center">
            <ActivityIcon
              size={35}
              className="mx-auto text-slate-300"
            />
            <p className="mt-3 font-medium text-slate-700">
              No activity found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Activity will appear here as your team works.
            </p>
          </div>
        ) : (
          <div className="space-y-0">
            {activities.map((item, index) => (
              <div key={item._id} className="relative flex gap-4 pb-7">
                {index !== activities.length - 1 && (
                  <div className="absolute bottom-0 left-4 top-9 w-px bg-slate-200" />
                )}

                <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <ActivityIcon size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.actor?.name || "Former member"}
                    </span>

                    <span
                      className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${actionStyles[item.action] || "bg-slate-100 text-slate-600"}`}
                    >
                      {formatAction(item.action)}
                    </span>
                  </div>

                  <p className="mt-1 break-words text-sm text-slate-600">
                    {item.description}
                  </p>

                  {(item.task || item.project || item.targetUser) && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.task && (
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                          Task: {item.task.title}
                        </span>
                      )}

                      {item.project && (
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                          Project: {item.project.name}
                        </span>
                      )}

                      {item.targetUser && (
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                          Member: {item.targetUser.name}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={12} />
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t pt-4">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            <div className="flex gap-2">
              <button
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((current) => current - 1)}
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
