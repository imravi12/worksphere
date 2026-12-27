import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

export interface Workspace {
  _id: string;
  name: string;
  description?: string;
  owner: string;
}

interface WorkspaceEntry {
  workspace: Workspace;
  role: "owner" | "manager" | "employee";
}

interface WorkspaceContextType {
  workspaces: WorkspaceEntry[];
  activeWorkspace: WorkspaceEntry | null;
  loading: boolean;
  createWorkspace: (name: string, description: string) => Promise<void>;
  selectWorkspace: (id: string) => void;
  refreshWorkspaces: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(
  undefined
);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [workspaces, setWorkspaces] = useState<WorkspaceEntry[]>([]);
  const [activeWorkspace, setActiveWorkspace] =
    useState<WorkspaceEntry | null>(null);
  const [loading, setLoading] = useState(true);

  const userId = user?.id;

  const refreshWorkspaces = useCallback(async () => {
    if (!userId) {
      setWorkspaces([]);
      setActiveWorkspace(null);
      setLoading(false);
      return;
    }

    try {
      const response = await api.get("/workspaces");
      const entries: WorkspaceEntry[] = response.data.workspaces || [];

      setWorkspaces(entries);

      const savedId = localStorage.getItem("activeWorkspaceId");
      const selected =
        entries.find((entry) => entry.workspace._id === savedId) ||
        entries[0] ||
        null;

      setActiveWorkspace(selected);

      if (selected) {
        localStorage.setItem("activeWorkspaceId", selected.workspace._id);
      } else {
        localStorage.removeItem("activeWorkspaceId");
      }
    } catch (error) {
      console.error("Failed to load workspaces:", error);
      setWorkspaces([]);
      setActiveWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshWorkspaces();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshWorkspaces]);

  const selectWorkspace = (id: string) => {
    const selected = workspaces.find(
      (entry) => entry.workspace._id === id
    );

    if (selected) {
      setActiveWorkspace(selected);
      localStorage.setItem("activeWorkspaceId", id);
    }
  };

  const createWorkspace = async (name: string, description: string) => {
    await api.post("/workspaces", { name, description });
    await refreshWorkspaces();
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        loading,
        createWorkspace,
        selectWorkspace,
        refreshWorkspaces,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace() {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }

  return context;
}