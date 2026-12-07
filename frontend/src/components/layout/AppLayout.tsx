import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import WorkspaceSwitcher from "./WorkspaceSwitcher";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="min-h-screen min-w-0 md:ml-64">
        <Header onMenuClick={() => setSidebarOpen(true)} />

        <main className="min-w-0 overflow-x-hidden p-4 md:p-6 lg:p-8">
          <WorkspaceSwitcher />
          <Outlet />
        </main>
      </div>
    </div>
  );
}