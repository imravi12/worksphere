
import { Plus, CalendarDays } from "lucide-react";
import type { Task } from "../types";

const tasks: Task[] = [
  {
    _id: "1",
    title: "Create login page",
    status: "todo",
    priority: "high",
    dueDate: "2026-12-10",
  },
  {
    _id: "2",
    title: "Design dashboard",
    status: "todo",
    priority: "medium",
    dueDate: "2026-12-12",
  },
  {
    _id: "3",
    title: "Build API integration",
    status: "in-progress",
    priority: "high",
    dueDate: "2026-12-15",
  },
  {
    _id: "4",
    title: "Create database schema",
    status: "done",
    priority: "low",
    dueDate: "2026-12-05",
  },
];

const columns = [
  { id: "todo", title: "To Do" },
  { id: "in-progress", title: "In Progress" },
  { id: "done", title: "Completed" },
] as const;

const priorityColors: Record<string, string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-emerald-100 text-emerald-700",
};

export default function Tasks() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Task Board</h2>
          <p className="text-sm text-slate-500">
            Manage tasks across your projects.
          </p>
        </div>

        <button className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white">
          <Plus size={18} /> Add Task
        </button>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        {columns.map((column) => (
          <section
            key={column.id}
            className="rounded-2xl bg-slate-100 p-4"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">{column.title}</h3>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold">
                {tasks.filter((task) => task.status === column.id).length}
              </span>
            </div>

            <div className="space-y-3">
              {tasks
                .filter((task) => task.status === column.id)
                .map((task) => (
                  <article
                    key={task._id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <h4 className="font-semibold">{task.title}</h4>

                    <span
                      className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${priorityColors[task.priority]}`}
                    >
                      {task.priority} priority
                    </span>

                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays size={15} />
                      {task.dueDate}
                    </div>
                  </article>
                ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
