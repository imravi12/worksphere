
import { Bell, Menu, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { LogOut } from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/projects": "Projects",
  "/tasks": "My Tasks",
  "/team": "Team Members",
  "/settings": "Settings",
};

export default function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();
  const title = titles[location.pathname] || "WorkSphere";

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="text-slate-600 lg:hidden"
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

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 md:flex">
          <Search size={17} className="text-slate-400" />
          <input
            placeholder="Search..."
            className="w-32 bg-transparent text-sm outline-none"
          />
        </div>

        <button
          aria-label="Notifications"
          className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <Bell size={21} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>
        {/* User Profile */}
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold     text-indigo-700">
          {user?.name?.charAt(0)?.toUpperCase() || "R"}
        </div>

        {/* NEW: Logout Button */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-red-600"
        >
        <LogOut size={18} />
        <span>Logout</span>
        </button>
      </div>
    </header>
  );
}
