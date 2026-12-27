
import { useState, type FormEvent } from "react";
import { Bell, LogOut, Menu, Search } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface HeaderProps {
  onMenuClick: () => void;
}

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/projects": "Projects",
  "/tasks": "My Tasks",
  "/team": "Team Members",
  "/activity": "Activity",
  "/settings": "Settings",
};

export default function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();
  const title = titles[location.pathname] || "WorkSphere";

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/tasks?search=${encodeURIComponent(trimmed)}` : "/tasks");
  };

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={24} />
        </button>

        <div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            Welcome to your workspace
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <form
          onSubmit={handleSearch}
          className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 md:flex"
        >
          <Search size={17} className="text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search tasks"
            placeholder="Search tasks..."
            className="w-36 bg-transparent text-sm outline-none"
          />
        </form>

        <button
          type="button"
          onClick={() => navigate("/activity")}
          aria-label="View workspace activity"
          title="View workspace activity"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
        >
          <Bell size={20} />
        </button>

        {/* User Profile */}
        <div
          title={user?.email || user?.name}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700"
        >
          {user?.name?.charAt(0)?.toUpperCase() || "W"}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-red-600"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
