
import { Plus, FolderKanban, ArrowUpRight } from "lucide-react";

const projects = [
  { name: "Website Redesign", status: "Active", progress: 75 },
  { name: "Mobile Application", status: "Active", progress: 45 },
  { name: "Marketing Campaign", status: "Completed", progress: 100 },
];

export default function Projects() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">All Projects</h2>
          <p className="text-sm text-slate-500">
            Organize and track your team's projects.
          </p>
        </div>

        <button className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white">
          <Plus size={18} /> New Project
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <div
            key={project.name}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
                <FolderKanban size={23} />
              </div>
              <ArrowUpRight size={20} className="text-slate-400" />
            </div>

            <h3 className="mt-5 text-lg font-bold">{project.name}</h3>

            <span className="mt-2 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {project.status}
            </span>

            <div className="mt-6 flex justify-between text-sm">
              <span className="text-slate-500">Progress</span>
              <span className="font-semibold">{project.progress}%</span>
            </div>

            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-indigo-500"
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
