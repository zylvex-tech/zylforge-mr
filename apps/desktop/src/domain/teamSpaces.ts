// Local team spaces — real, local-first collaboration scaffolding. Teams and
// members live in a zustand store persisted to localStorage. No cloud, no
// server: sharing a project bundle means copying the local .zylforge.json path
// to a teammate on the same device.
import { create } from "zustand";

export type TeamMember = {
  id: string;
  name: string;
  addedAt: number;
};

export type Team = {
  id: string;
  name: string;
  members: TeamMember[];
  createdAt: number;
};

type TeamSpacesState = {
  teams: Team[];
  createTeam: (name: string) => Team;
  removeTeam: (teamId: string) => void;
  addMember: (teamId: string, name: string) => void;
  removeMember: (teamId: string, memberId: string) => void;
  reset: () => void;
};

const STORAGE_KEY = "zylforge-team-spaces";
const MAX_TEAMS = 50;
const MAX_MEMBERS_PER_TEAM = 200;

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadPersisted(): Team[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is Team => {
        if (!t || typeof t !== "object") return false;
        const item = t as Partial<Team>;
        return typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.members);
      })
      .slice(0, MAX_TEAMS);
  } catch {
    return [];
  }
}

function persist(teams: Team[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
  } catch {
    // private mode — session state remains valid
  }
}

export const useTeamSpaces = create<TeamSpacesState>((set) => ({
  teams: loadPersisted(),

  createTeam: (name) => {
    const team: Team = {
      id: newId("team"),
      name: name.trim() || "Untitled team",
      members: [],
      createdAt: Date.now(),
    };
    set((state) => {
      const teams = [team, ...state.teams].slice(0, MAX_TEAMS);
      persist(teams);
      return { teams };
    });
    return team;
  },

  removeTeam: (teamId) => {
    set((state) => {
      const teams = state.teams.filter((t) => t.id !== teamId);
      persist(teams);
      return { teams };
    });
  },

  addMember: (teamId, name) => {
    const member: TeamMember = { id: newId("member"), name: name.trim() || "Unnamed member", addedAt: Date.now() };
    set((state) => {
      const teams = state.teams.map((t) =>
        t.id === teamId ? { ...t, members: [...t.members, member].slice(0, MAX_MEMBERS_PER_TEAM) } : t,
      );
      persist(teams);
      return { teams };
    });
  },

  removeMember: (teamId, memberId) => {
    set((state) => {
      const teams = state.teams.map((t) =>
        t.id === teamId ? { ...t, members: t.members.filter((m) => m.id !== memberId) } : t,
      );
      persist(teams);
      return { teams };
    });
  },

  reset: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ teams: [] });
  },
}));
