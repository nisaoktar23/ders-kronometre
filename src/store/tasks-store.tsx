import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { loadJSON, saveJSON, StorageKeys } from '@/lib/storage';
import { dayKey } from '@/lib/time';

export const SUBJECTS = [
  'Matematik',
  'Fizik',
  'Kimya',
  'Biyoloji',
  'Türkçe',
  'Tarih',
  'Coğrafya',
  'İngilizce',
] as const;

export type Task = {
  id: string;
  /** Konu / açıklama. Boşsa yalnızca ders adı gösterilir. */
  title: string;
  subject: string | null;
  done: boolean;
  /** Görevin ait olduğu gün. Bitmeyen görevler ertesi güne taşınır. */
  dayKey: string;
  createdAt: number;
  /** Önceki günden devredildiyse true. */
  carried?: boolean;
};

type State = { hydrated: boolean; tasks: Task[] };

type Action =
  | { type: 'hydrate'; tasks: Task[] }
  | { type: 'rollover' }
  | { type: 'add'; title: string; subject: string | null }
  | { type: 'toggle'; id: string }
  | { type: 'rename'; id: string; title: string }
  | { type: 'remove'; id: string }
  | { type: 'clearDone' }
  | { type: 'reset' };

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Eski günlerin tamamlanmış görevlerini at, bitmeyenleri bugüne taşı. */
function rollover(tasks: Task[]): Task[] {
  const today = dayKey();
  let changed = false;
  const next: Task[] = [];
  for (const task of tasks) {
    if (task.dayKey === today) {
      next.push(task);
    } else if (!task.done) {
      changed = true;
      next.push({ ...task, dayKey: today, carried: true });
    } else {
      changed = true;
    }
  }
  return changed ? next : tasks;
}

function isTask(value: unknown): value is Task {
  const t = value as Task;
  return !!t && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.done === 'boolean';
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return { hydrated: true, tasks: rollover(action.tasks) };
    case 'rollover': {
      const tasks = rollover(state.tasks);
      return tasks === state.tasks ? state : { ...state, tasks };
    }
    case 'add': {
      const title = action.title.trim();
      if (!title && !action.subject) return state;
      const task: Task = {
        id: newId(),
        title,
        subject: action.subject,
        done: false,
        dayKey: dayKey(),
        createdAt: Date.now(),
      };
      return { ...state, tasks: [...state.tasks, task] };
    }
    case 'toggle':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
      };
    case 'rename': {
      const title = action.title.trim();
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          // Konu boşaltılırsa ve ders etiketi varsa görev ders adıyla kalır; ikisi de boşsa değişmez.
          t.id === action.id && (title || t.subject) ? { ...t, title } : t,
        ),
      };
    }
    case 'remove':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case 'clearDone':
      return { ...state, tasks: state.tasks.filter((t) => !t.done) };
    case 'reset':
      return { ...state, tasks: [] };
  }
}

type TasksContextValue = {
  hydrated: boolean;
  /** Bekleyenler önce (eklenme sırasına göre), tamamlananlar sonda. */
  tasks: Task[];
  doneCount: number;
  actions: {
    add: (title: string, subject: string | null) => void;
    toggle: (id: string) => void;
    rename: (id: string, title: string) => void;
    remove: (id: string) => void;
    clearDone: () => void;
    reset: () => void;
  };
};

const TasksContext = createContext<TasksContextValue | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { hydrated: false, tasks: [] });

  useEffect(() => {
    let cancelled = false;
    loadJSON<unknown[]>(StorageKeys.tasks).then((raw) => {
      if (cancelled) return;
      const tasks = Array.isArray(raw) ? raw.filter(isTask) : [];
      dispatch({ type: 'hydrate', tasks });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (state.hydrated) saveJSON(StorageKeys.tasks, state.tasks);
  }, [state.hydrated, state.tasks]);

  // Uygulama gece yarısını geçip öne gelirse listeyi yeni güne taşı.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') dispatch({ type: 'rollover' });
    });
    return () => sub.remove();
  }, []);

  const actions = useMemo<TasksContextValue['actions']>(
    () => ({
      add: (title, subject) => dispatch({ type: 'add', title, subject }),
      toggle: (id) => dispatch({ type: 'toggle', id }),
      rename: (id, title) => dispatch({ type: 'rename', id, title }),
      remove: (id) => dispatch({ type: 'remove', id }),
      clearDone: () => dispatch({ type: 'clearDone' }),
      reset: () => dispatch({ type: 'reset' }),
    }),
    [],
  );

  const value = useMemo<TasksContextValue>(() => {
    const pending = state.tasks.filter((t) => !t.done);
    const done = state.tasks.filter((t) => t.done);
    return {
      hydrated: state.hydrated,
      tasks: [...pending, ...done],
      doneCount: done.length,
      actions,
    };
  }, [state, actions]);

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error('useTasks, <TasksProvider> içinde kullanılmalı');
  return ctx;
}
