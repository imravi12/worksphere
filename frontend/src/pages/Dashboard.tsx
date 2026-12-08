
import { useEffect, useState } from "react";
import {
  FolderKanban,
  ListTodo,
  CheckCircle2,
  Clock,
  ArrowRight,
  Activity as ActivityIcon,
  CalendarDays,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useWorkspace } from "../context/WorkspaceContext";

interface Project {
  _id: string;
  name: string;
  status: string;
  dueDate?: string;
}

interface Task {
  _id: string;
  title: string;
  status: string;
  priority: string;
  dueDate?: string;
  project?: {
    _id?: string;
    name: string;
  } | string;
}

interface RecentActivity {
  _id: string;
  action: string;
  description: string;
  createdAt: string;
  actor?: {
    name: string;
  } | null;
}

export default function Dashboard() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.workspace._id;

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  useEffect(() => {
    if (!workspaceId) {
      setProjects([]);
      setTasks([]);
      setActivities([]);
      setLoading(false);
      return;
    }

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [projectResponse, taskResponse, activityResponse] =
        await Promise.all([
          api.get(`/projects/${workspaceId}`, {
            params: { page: 1, limit: 100 },
          }),
          api.get(`/tasks/${workspaceId}`, {
            params: { page: 1, limit: 100 },
          }),
          api.get(`/activities/${workspaceId}`, {
            params: { page: 1, limit: 5 },
          }),
        ]);

        setProjects(projectResponse.data.projects || []);
        setTasks(taskResponse.data.tasks || []);
        setActivities(activityResponse.data.activities || []);
      } catch (err: any) {
        setError(
          err.response?.data?.message || "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadDashboard();
  }, [workspaceId]);

  if (!workspaceId) {
    return (
      <div className="rounded-xl border bg-white p-10 text-center">
        <FolderKanban className="mx-auto text-indigo-500" size={40} />
        <h2 className="mt-3 text-lg font-semibold">
          Welcome to WorkSphere
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Create a workspace to start managing your projects and tasks.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-500">
        Loading dashboard...
      </div>
    );
  }

  const completedTasks = tasks.filter(
    (task) => task.status === "done"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "todo"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "in-progress"
  ).length;

  const completionRate = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  const stats = [
    {
      title: "Total Projects",
      value: projects.length,
      icon: FolderKanban,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Total Tasks",
      value: tasks.length,
      icon: ListTodo,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Completed Tasks",
      value: completedTasks,
      icon: CheckCircle2,
      color: "bg-green-50 text-green-600",
    },
    {
      title: "Pending Tasks",
      value: pendingTasks,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  const getProjectTasks = (projectId: string) =>
    tasks.filter((task) => {
      if (!task.project || typeof task.project === "string") {
        return task.project === projectId;
      }

      return task.project._id === projectId;
    });

  const upcomingTasks = tasks
    .filter((task) => task.dueDate && task.status !== "done")
    .sort(
      (a, b) =>
        new Date(a.dueDate!).getTime() -
        new Date(b.dueDate!).getTime()
    )
    .slice(0, 5);

  const getDeadlineLabel = (date: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(date);
    due.setHours(0, 0, 0, 0);

    const difference = Math.ceil(
      (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (difference < 0) {
      return {
        label: `${Math.abs(difference)} days overdue`,
        color: "bg-red-50 text-red-600",
      };
    }

    if (difference === 0) {
      return {
        label: "Due today",
        color: "bg-amber-50 text-amber-600",
      };
    }

    if (difference <= 3) {
      return {
        label: `${difference} days left`,
        color: "bg-amber-50 text-amber-600",
      };
    }

    return {
      label: `${difference} days left`,
      color: "bg-green-50 text-green-600",
    };
  };

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome to {activeWorkspace?.workspace.name}. Here's your
          workspace overview.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{stat.title}</p>
                <div className={`rounded-lg p-3 ${stat.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold text-slate-900">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Task Progress and Recent Tasks */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">
              Task Progress
            </h2>
            <span className="text-sm font-semibold text-indigo-600">
              {completionRate}%
            </span>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${completionRate}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xl font-bold text-slate-900">
                {pendingTasks}
              </p>
              <p className="text-xs text-slate-500">To Do</p>
            </div>

            <div>
              <p className="text-xl font-bold text-blue-600">
                {inProgressTasks}
              </p>
              <p className="text-xs text-slate-500">In Progress</p>
            </div>

            <div>
              <p className="text-xl font-bold text-green-600">
                {completedTasks}
              </p>
              <p className="text-xs text-slate-500">Completed</p>
            </div>
          </div>

          <Link
            to="/tasks"
            className="mt-6 flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View all tasks <ArrowRight size={16} />
          </Link>
        </section>

        <section className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">
              Recent Tasks
            </h2>
            <Link
              to="/tasks"
              className="text-sm font-medium text-indigo-600"
            >
              View all
            </Link>
          </div>

          <div className="mt-4 space-y-4">
            {tasks.slice(0, 5).map((task) => (
              <div
                key={task._id}
                className="flex items-center justify-between gap-3 border-b pb-3 last:border-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {typeof task.project === "object"
                      ? task.project?.name || "Project"
                      : "Project"}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs capitalize text-slate-600">
                  {task.status.replace("-", " ")}
                </span>
              </div>
            ))}

            {tasks.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                No tasks available yet.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Project Progress */}
      <section className="rounded-xl border bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">
            Project Progress
          </h2>
          <Link
            to="/projects"
            className="text-sm font-medium text-indigo-600"
          >
            View all projects
          </Link>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.slice(0, 6).map((project) => {
            const projectTasks = getProjectTasks(project._id);
            const projectCompleted = projectTasks.filter(
              (task) => task.status === "done"
            ).length;

            const progress = projectTasks.length
              ? Math.round(
                  (projectCompleted / projectTasks.length) * 100
                )
              : 0;

            return (
              <div
                key={project._id}
                className="rounded-lg border p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-slate-800">
                    {project.name}
                  </h3>
                  <FolderKanban
                    size={18}
                    className="shrink-0 text-indigo-500"
                  />
                </div>

                <div className="mt-4 flex justify-between text-xs text-slate-500">
                  <span>{projectTasks.length} tasks</span>
                  <span className="font-semibold text-indigo-600">
                    {progress}%
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="mt-3 text-xs capitalize text-slate-500">
                  Status: {project.status}
                </p>
              </div>
            );
          })}

          {projects.length === 0 && (
            <p className="py-6 text-sm text-slate-400">
              No projects created yet.
            </p>
          )}
        </div>
      </section>

      {/* Upcoming Deadlines */}
      <section className="rounded-xl border bg-white p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays size={20} className="text-indigo-600" />
            <h2 className="font-semibold text-slate-900">
              Upcoming Deadlines
            </h2>
          </div>

          <Link
            to="/tasks"
            className="text-sm font-medium text-indigo-600"
          >
            View all tasks
          </Link>
        </div>

        <div className="mt-5 space-y-4">
          {upcomingTasks.map((task) => {
            const deadline = getDeadlineLabel(task.dueDate!);

            return (
              <div
                key={task._id}
                className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Due: {new Date(task.dueDate!).toLocaleDateString()}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${deadline.color}`}
                >
                  {deadline.label}
                </span>
              </div>
            );
          })}

          {upcomingTasks.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">
              No upcoming deadlines.
            </p>
          )}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="rounded-xl border bg-white p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ActivityIcon size={20} className="text-indigo-600" />
            <h2 className="font-semibold text-slate-900">
              Recent Activity
            </h2>
          </div>

          <Link
            to="/activity"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            View all
          </Link>
        </div>

        <div className="mt-5 space-y-4">
          {activities.map((activity) => (
            <div
              key={activity._id}
              className="flex items-start gap-3 border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="rounded-full bg-indigo-50 p-2 text-indigo-600">
                <ActivityIcon size={16} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">
                    {activity.actor?.name || "Former member"}
                  </span>{" "}
                  {activity.description}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {new Date(activity.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}

          {activities.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">
              No recent activity yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
