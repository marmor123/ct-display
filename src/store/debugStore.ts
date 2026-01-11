import { create } from 'zustand';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  args?: any[]; // Store stringified args or keep references if careful
}

interface DebugState {
  logs: LogEntry[];
  isOpen: boolean;
  addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;
  setIsOpen: (isOpen: boolean) => void;
  toggle: () => void;
}

export const useDebugStore = create<DebugState>((set) => ({
  logs: [],
  isOpen: false,
  addLog: (entry) => set((state) => ({
    logs: [
      {
        ...entry,
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36),
        timestamp: new Date().toISOString()
      },
      ...state.logs
    ].slice(0, 500) // Keep last 500 logs
  })),
  clearLogs: () => set({ logs: [] }),
  setIsOpen: (isOpen) => set({ isOpen }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
}));
