
import {
  FolderKanban,
  CheckSquare,
  Clock,
  Users,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import StatCard from "../components/ui/StatCard";

const projects = [
  {
    name: "Website Redesign",
    description: "Redesign the company website",
    progress: 75,
    status: "In Progress",
    color: "bg-indigo-500",
  },
  {
    name: "Mobile Application",
    description: "Build the mobile application",
    progress: 45,
    status: "In Progress",
    color: "bg-violet-500",
  },
  {
    name: "Marketing Campaign",
    description: "Launch the new marketing campaign",
    progress: 100,
    status: "Completed",
    color: "bg-emerald-500",
  },
];

const activities = [
  "Ravi created a new project",
  "A task was marked as completed",
  "A new team member joined",
];

export default function Dashboard() {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Good evening, Ravi 👋</h2>
          <p className="mt-1 text-sm text-slate-500">
            Here's what's happening in your workspace.
          </p>
        </div>

        <button className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700">
          <Plus size={18} />
          Create Project
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Projects"
          value={12}
          icon={FolderKanban}
          color="bg-indigo-100 text-indigo-600"
          description="Sample dashboard data"
        />
        <StatCard
          title="Active Projects"
          value={8}
          icon={Clock}
          color="bg-amber-100 text-amber-600"
          description="Sample dashboard data"
        />
        <StatCard
          title="Completed Tasks"
          value={34}
          icon={CheckSquare}
          color="bg-emerald-100 text-emerald-600"
          description="Sample dashboard data"
        />
        <StatCard
          title="Team Members"
          value={6}
          icon={Users}
          color="bg-violet-100 text-violet-600"
          description="Sample dashboard data"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">Recent Projects</h3>
              <p className="text-sm text-slate-500">
                Track your team's progress
              </p>
            </div>
            <ArrowUpRight size={20} className="text-slate-400" />
          </div>

          <div className="space-y-6">
            {projects.map((project) => (
              <div key={project.name}>
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <h4 className="font-semibold">{project.name}</h4>
                    <p className="text-sm text-slate-500">
                      {project.description}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-slate-600">
                    {project.progress}%
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${project.color}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {project.status}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-bold">Recent Activity</h3>
          <p className="mb-6 text-sm text-slate-500">
            Latest workspace updates
          </p>

          <div className="space-y-5">
            {activities.map((activity, index) => (
              <div key={index} className="flex gap-3">
                <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-500" />
                <p className="text-sm text-slate-600">{activity}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
