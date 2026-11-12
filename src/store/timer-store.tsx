import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { haptics } from '@/lib/haptics';
import { loadJSON, saveJSON, StorageKeys } from '@/lib/storage';
import { addDays, dayKey } from '@/lib/time';
import { useSettings } from '@/store/settings-store';

/* -------------------------------------------------------------------------- */
/*                                  Sabitler                                  */
/* -------------------------------------------------------------------------- */

export const POMODORO = {
  /** Görselde bir "set" kaç pomodorodan oluşur. */
  setSize: 4,
} as const;

export const TARGET_LIMITS = { min: 5, max: 16 * 60, step: 15 } as const;
export const FOCUS_LIMITS = { min: 5, max: 90, step: 5 } as const;
export const REST_LIMITS = { min: 1, max: 30, step: 1 } as const;
export const LONG_BREAK_LIMITS = { min: 10, max: 45, step: 5 } as const;

const DEFAULT_TARGET_MINUTES = 180;
/** Seri (streak) için bir günün "aktif" sayılması gereken minimum odak süresi. */
export const ACTIVE_DAY_MS = 60 * 1000;
/** Bundan kısa çalışmalar geçmişe seans olarak yazılmaz (ama süreye sayılır). */
const MIN_SESSION_MS = 30 * 1000;
/** Aynı moddaki iki çalışma arasında bu kadar kısa ara varsa tek seans sayılır. */
const SESSION_MERGE_GAP_MS = 5 * 60 * 1000;
const MAX_SESSIONS = 1000;
const TICK_MS = 500;
const KEEP_AWAKE_TAG = 'odak-timer';

/* -------------------------------------------------------------------------- */
/*                                   Tipler                                   */
/* -------------------------------------------------------------------------- */

export type TimerMode = 'stopwatch' | 'pomodoro';
export type PomodoroPhase = 'focus' | 'rest';

export type Session = {
  id: string;
  mode: TimerMode;
  startedAt: number;
  endedAt: number;
  /** Seans içinde gerçekten çalışılan süre (duraklatmalar hariç). */
  focusMs: number;
  /** Pomodoro odak fazı sonuna kadar tamamlandıysa true. */
  completed: boolean;
};

type ActiveSession = { mode: TimerMode; startedAt: number; focusMs: number };

type PersistedState = {
  mode: TimerMode;
  targetMinutes: number;
  focusMinutes: number;
  restMinutes: number;
  autoStartRest: boolean;
  /** Her set (POMODORO.setSize odak) sonunda bir uzun mola. */
  longBreakEnabled: boolean;
  longBreakMinutes: number;
  /** dayKey -> o gün biriken odak süresi (ms). Hem kronometre hem pomodoro odak fazı yazar. */
  focusLog: Record<string, number>;
  /** dayKey -> tamamlanan pomodoro sayısı. */
  pomodoroLog: Record<string, number>;
  /** dayKey -> o gün geçerli olan hedef (dk). İstatistikte geçmiş günler kendi hedefiyle ölçülür. */
  dailyTargets: Record<string, number>;
  sessions: Session[];
  currentSession: ActiveSession | null;
  stopwatch: { running: boolean; elapsedMs: number };
  /** long: mevcut mola fazı uzun mola mı. */
  pomodoro: { phase: PomodoroPhase; running: boolean; remainingMs: number; long: boolean };
  /** Son ilerletme anı. Yalnızca bir sayaç çalışırken dolu olur. */
  lastTickAt: number | null;
};

type TimerState = PersistedState & {
  hydrated: boolean;
  /** Bir pomodoro fazı kendiliğinden bittiğinde UI'da bildirim göstermek için. */
  phaseEvent: { id: number; finished: PomodoroPhase } | null;
};

export type PomodoroConfig = Partial<
  Pick<PersistedState, 'focusMinutes' | 'restMinutes' | 'autoStartRest' | 'longBreakEnabled' | 'longBreakMinutes'>
>;

type Action =
  | { type: 'hydrate'; payload: Partial<PersistedState> | null; now: number }
  | { type: 'tick'; now: number }
  | { type: 'start'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'reset'; now: number }
  | { type: 'skipPhase'; now: number }
  | { type: 'setMode'; mode: TimerMode }
  | { type: 'setTarget'; minutes: number }
  | { type: 'setPomodoroConfig'; config: PomodoroConfig }
  | { type: 'deleteSession'; id: string }
  | { type: 'resetAllData' }
  | { type: 'dismissPhaseEvent' };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(value)));

export function clampTarget(minutes: number) {
  if (!Number.isFinite(minutes)) return DEFAULT_TARGET_MINUTES;
  return clamp(minutes, TARGET_LIMITS.min, TARGET_LIMITS.max);
}

type DurationConfig = Pick<PersistedState, 'focusMinutes' | 'restMinutes' | 'longBreakMinutes'>;

function phaseDuration(state: DurationConfig, phase: PomodoroPhase, long = false) {
  if (phase === 'focus') return state.focusMinutes * 60 * 1000;
  return (long ? state.longBreakMinutes : state.restMinutes) * 60 * 1000;
}

/** Mevcut fazın tam süresi (uzun mola dahil). */
function currentDuration(state: PersistedState) {
  return phaseDuration(state, state.pomodoro.phase, state.pomodoro.long);
}

const initialState: TimerState = {
  hydrated: false,
  mode: 'stopwatch',
  targetMinutes: DEFAULT_TARGET_MINUTES,
  focusMinutes: 25,
  restMinutes: 5,
  autoStartRest: false,
  longBreakEnabled: true,
  longBreakMinutes: 15,
  focusLog: {},
  pomodoroLog: {},
  dailyTargets: {},
  sessions: [],
  currentSession: null,
  stopwatch: { running: false, elapsedMs: 0 },
  pomodoro: { phase: 'focus', running: false, remainingMs: 25 * 60 * 1000, long: false },
  lastTickAt: null,
  phaseEvent: null,
};

/* -------------------------------------------------------------------------- */
/*                                  Reducer                                   */
/* -------------------------------------------------------------------------- */

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Odak süresini günlüğe, günün hedef kaydına ve açık seansa işler. */
function addFocus(state: TimerState, ms: number, now: number): TimerState {
  if (ms <= 0) return state;
  const key = dayKey(new Date(now));
  return {
    ...state,
    focusLog: { ...state.focusLog, [key]: (state.focusLog[key] ?? 0) + ms },
    dailyTargets:
      state.dailyTargets[key] === state.targetMinutes
        ? state.dailyTargets
        : { ...state.dailyTargets, [key]: state.targetMinutes },
    currentSession: state.currentSession
      ? { ...state.currentSession, focusMs: state.currentSession.focusMs + ms }
      : state.currentSession,
  };
}

/** Açık seansı kapatıp geçmişe yazar; kısa bir aradan sonra devam edildiyse öncekiyle birleştirir. */
function closeSession(state: TimerState, endedAt: number, completed = false): TimerState {
  const current = state.currentSession;
  if (!current) return state;

  const sessions = state.sessions;
  const last = sessions[sessions.length - 1];
  const canMerge =
    !!last &&
    last.mode === current.mode &&
    !last.completed &&
    current.startedAt - last.endedAt <= SESSION_MERGE_GAP_MS &&
    dayKey(new Date(last.startedAt)) === dayKey(new Date(current.startedAt));

  if (canMerge) {
    const merged: Session = {
      ...last,
      endedAt,
      focusMs: last.focusMs + current.focusMs,
      completed,
    };
    return { ...state, currentSession: null, sessions: [...sessions.slice(0, -1), merged] };
  }

  if (current.focusMs < MIN_SESSION_MS && !completed) {
    return { ...state, currentSession: null };
  }

  const session: Session = {
    id: newId(),
    mode: current.mode,
    startedAt: current.startedAt,
    endedAt,
    focusMs: current.focusMs,
    completed,
  };
  return {
    ...state,
    currentSession: null,
    sessions: [...sessions, session].slice(-MAX_SESSIONS),
  };
}

/**
 * Çalışan sayacı `now` anına kadar ilerletir. Süre zaman damgası farkından hesaplandığı için
 * interval kayması, arka plana alma veya uygulamanın kapanıp açılması sonucu bozmaz.
 */
function advance(state: TimerState, now: number): TimerState {
  if (state.lastTickAt == null) return state;
  const from = state.lastTickAt;
  const delta = Math.max(0, now - from);

  if (state.stopwatch.running) {
    const s = addFocus(state, delta, now);
    return {
      ...s,
      lastTickAt: now,
      stopwatch: { ...s.stopwatch, elapsedMs: s.stopwatch.elapsedMs + delta },
    };
  }

  if (state.pomodoro.running) {
    const { phase, remainingMs } = state.pomodoro;
    const used = Math.min(delta, remainingMs);
    const left = remainingMs - used;
    const phaseEnd = from + used;
    let s = phase === 'focus' ? addFocus(state, used, phaseEnd) : state;

    if (left > 0) {
      return { ...s, lastTickAt: now, pomodoro: { ...s.pomodoro, remainingMs: left } };
    }

    // Faz bitti.
    const next: PomodoroPhase = phase === 'focus' ? 'rest' : 'focus';
    const event = { id: (s.phaseEvent?.id ?? 0) + 1, finished: phase };

    let long = false;
    if (phase === 'focus') {
      const key = dayKey(new Date(phaseEnd));
      const count = (s.pomodoroLog[key] ?? 0) + 1;
      s = closeSession(s, phaseEnd, true);
      s = { ...s, pomodoroLog: { ...s.pomodoroLog, [key]: count } };
      // Her set sonunda (4., 8., ... pomodoro) uzun mola.
      long = s.longBreakEnabled && count % POMODORO.setSize === 0;

      if (s.autoStartRest) {
        // Mola, odağın bittiği andan itibaren kendiliğinden işler; kalan süreyi de tüket.
        return advance(
          {
            ...s,
            lastTickAt: phaseEnd,
            phaseEvent: event,
            pomodoro: { phase: 'rest', running: true, remainingMs: phaseDuration(s, 'rest', long), long },
          },
          now,
        );
      }
    }

    // Sıradaki faza geç ve kullanıcının başlatmasını bekle.
    return {
      ...s,
      lastTickAt: null,
      phaseEvent: event,
      pomodoro: { phase: next, running: false, remainingMs: phaseDuration(s, next, long), long },
    };
  }

  return { ...state, lastTickAt: null };
}

/** İlerletir, sayaçları durdurur ve açık seansı kapatır. */
function halt(state: TimerState, now: number): TimerState {
  const s = closeSession(advance(state, now), now);
  return {
    ...s,
    lastTickAt: null,
    stopwatch: { ...s.stopwatch, running: false },
    pomodoro: { ...s.pomodoro, running: false },
  };
}

function reducer(state: TimerState, action: Action): TimerState {
  switch (action.type) {
    case 'hydrate': {
      const p = action.payload ?? {};
      const merged: TimerState = {
        ...state,
        ...p,
        stopwatch: { ...state.stopwatch, ...p.stopwatch },
        pomodoro: { ...state.pomodoro, ...p.pomodoro },
        targetMinutes: clampTarget(p.targetMinutes ?? state.targetMinutes),
        focusMinutes: clamp(p.focusMinutes ?? state.focusMinutes, FOCUS_LIMITS.min, FOCUS_LIMITS.max),
        restMinutes: clamp(p.restMinutes ?? state.restMinutes, REST_LIMITS.min, REST_LIMITS.max),
        longBreakMinutes: clamp(
          p.longBreakMinutes ?? state.longBreakMinutes,
          LONG_BREAK_LIMITS.min,
          LONG_BREAK_LIMITS.max,
        ),
        focusLog: p.focusLog ?? {},
        pomodoroLog: p.pomodoroLog ?? {},
        dailyTargets: p.dailyTargets ?? {},
        sessions: Array.isArray(p.sessions) ? p.sessions : [],
        currentSession: p.currentSession ?? null,
        hydrated: true,
      };
      // Uygulama kapalıyken geçen süreyi de hesaba kat.
      return advance(merged, action.now);
    }

    case 'tick':
      return advance(state, action.now);

    case 'start': {
      const s = advance(state, action.now);
      if (s.stopwatch.running || s.pomodoro.running) return s;
      const countsAsFocus = s.mode === 'stopwatch' || s.pomodoro.phase === 'focus';
      const base: TimerState = {
        ...s,
        lastTickAt: action.now,
        currentSession: countsAsFocus ? { mode: s.mode, startedAt: action.now, focusMs: 0 } : null,
      };
      return s.mode === 'stopwatch'
        ? { ...base, stopwatch: { ...s.stopwatch, running: true } }
        : { ...base, phaseEvent: null, pomodoro: { ...s.pomodoro, running: true } };
    }

    case 'pause':
      return halt(state, action.now);

    case 'reset': {
      // O ana kadar çalışılan süre "Tamamlanan"a ve geçmişe yazılmış olarak kalır.
      const s = halt(state, action.now);
      if (s.mode === 'stopwatch') {
        return { ...s, stopwatch: { running: false, elapsedMs: 0 } };
      }
      return {
        ...s,
        phaseEvent: null,
        pomodoro: { ...s.pomodoro, remainingMs: currentDuration(s) },
      };
    }

    case 'skipPhase': {
      const s = halt(state, action.now);
      const next: PomodoroPhase = s.pomodoro.phase === 'focus' ? 'rest' : 'focus';
      return {
        ...s,
        phaseEvent: null,
        // Atlanan odak pomodoro sayılmadığı için ardından normal mola gelir.
        pomodoro: { phase: next, running: false, remainingMs: phaseDuration(s, next), long: false },
      };
    }

    case 'setMode':
      // Bir sayaç çalışırken mod değiştirilemez; çift sayımı önler.
      if (state.stopwatch.running || state.pomodoro.running) return state;
      return { ...state, mode: action.mode };

    case 'setTarget': {
      const targetMinutes = clampTarget(action.minutes);
      const key = dayKey();
      return {
        ...state,
        targetMinutes,
        // Bugün çalışma varsa bugünün hedefini de güncelle.
        dailyTargets: state.focusLog[key]
          ? { ...state.dailyTargets, [key]: targetMinutes }
          : state.dailyTargets,
      };
    }

    case 'setPomodoroConfig': {
      const { config } = action;
      const next = {
        ...state,
        focusMinutes:
          config.focusMinutes != null
            ? clamp(config.focusMinutes, FOCUS_LIMITS.min, FOCUS_LIMITS.max)
            : state.focusMinutes,
        restMinutes:
          config.restMinutes != null
            ? clamp(config.restMinutes, REST_LIMITS.min, REST_LIMITS.max)
            : state.restMinutes,
        autoStartRest: config.autoStartRest ?? state.autoStartRest,
        longBreakEnabled: config.longBreakEnabled ?? state.longBreakEnabled,
        longBreakMinutes:
          config.longBreakMinutes != null
            ? clamp(config.longBreakMinutes, LONG_BREAK_LIMITS.min, LONG_BREAK_LIMITS.max)
            : state.longBreakMinutes,
      };
      const { running, remainingMs } = state.pomodoro;
      // Uzun mola kapatılırsa bekleyen uzun mola normal molaya döner.
      const long = state.pomodoro.long && next.longBreakEnabled;
      const oldDuration = currentDuration(state);
      const newDuration = phaseDuration(next, state.pomodoro.phase, long);
      // Başlanmamış faz yeni süreyi alır; yarıdaki faz yeni sürenin üstüne çıkamaz.
      const pristine = !running && remainingMs >= oldDuration;
      return {
        ...next,
        pomodoro: {
          ...state.pomodoro,
          long,
          remainingMs: pristine ? newDuration : Math.min(remainingMs, newDuration),
        },
      };
    }

    case 'deleteSession': {
      const session = state.sessions.find((s) => s.id === action.id);
      if (!session) return state;
      const key = dayKey(new Date(session.startedAt));
      const focusLeft = Math.max(0, (state.focusLog[key] ?? 0) - session.focusMs);
      const pomodoroLeft = Math.max(0, (state.pomodoroLog[key] ?? 0) - (session.completed ? 1 : 0));
      return {
        ...state,
        sessions: state.sessions.filter((s) => s.id !== action.id),
        focusLog: { ...state.focusLog, [key]: focusLeft },
        pomodoroLog: { ...state.pomodoroLog, [key]: pomodoroLeft },
      };
    }

    case 'resetAllData':
      // Ayarlar (hedef, süreler) korunur; tüm kayıtlar ve sayaçlar sıfırlanır.
      return {
        ...state,
        focusLog: {},
        pomodoroLog: {},
        dailyTargets: {},
        sessions: [],
        currentSession: null,
        lastTickAt: null,
        phaseEvent: null,
        stopwatch: { running: false, elapsedMs: 0 },
        pomodoro: { phase: 'focus', running: false, remainingMs: phaseDuration(state, 'focus'), long: false },
      };

    case 'dismissPhaseEvent':
      return { ...state, phaseEvent: null };
  }
}

/* -------------------------------------------------------------------------- */
/*                                 Türetilmiş                                 */
/* -------------------------------------------------------------------------- */

function computeStreak(focusLog: Record<string, number>, today: Date) {
  const isActive = (d: Date) => (focusLog[dayKey(d)] ?? 0) >= ACTIVE_DAY_MS;
  // Bugün henüz çalışılmadıysa seri dünden itibaren sayılır (bozulmuş sayılmaz).
  let cursor = isActive(today) ? today : addDays(today, -1);
  let streak = 0;
  while (isActive(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Pazartesi ile başlayan içinde bulunulan hafta. */
function computeWeek(focusLog: Record<string, number>, today: Date) {
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = addDays(today, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return {
      key: dayKey(date),
      active: (focusLog[dayKey(date)] ?? 0) >= ACTIVE_DAY_MS,
      isToday: i === mondayOffset,
    };
  });
}

/* -------------------------------------------------------------------------- */
/*                                  Provider                                  */
/* -------------------------------------------------------------------------- */

export type TimerRecords = Pick<
  PersistedState,
  'focusLog' | 'pomodoroLog' | 'dailyTargets' | 'sessions' | 'currentSession'
>;

type TimerContextValue = {
  hydrated: boolean;
  mode: TimerMode;
  running: boolean;
  targetMinutes: number;
  todayFocusSeconds: number;
  stopwatchSeconds: number;
  pomodoro: {
    phase: PomodoroPhase;
    running: boolean;
    remainingSeconds: number;
    durationSeconds: number;
    /** 0 → 1: mevcut fazın ne kadarının geçtiği. */
    progress: number;
    completedToday: number;
    /** Fazın hiç başlatılmadığı (tam süre) durum. */
    pristine: boolean;
    focusMinutes: number;
    restMinutes: number;
    autoStartRest: boolean;
    longBreakEnabled: boolean;
    longBreakMinutes: number;
    /** Mevcut mola uzun mola mı. */
    isLongBreak: boolean;
    /** Sayaç çalışıyorsa fazın biteceği an (ms). Arka plan bildirimi için. */
    endsAt: number | null;
  };
  phaseEvent: TimerState['phaseEvent'];
  streak: number;
  week: { key: string; active: boolean; isToday: boolean }[];
  records: TimerRecords;
  actions: {
    start: () => void;
    pause: () => void;
    reset: () => void;
    skipPhase: () => void;
    setMode: (mode: TimerMode) => void;
    setTarget: (minutes: number) => void;
    setPomodoroConfig: (config: PomodoroConfig) => void;
    deleteSession: (id: string) => void;
    resetAllData: () => void;
    dismissPhaseEvent: () => void;
  };
};

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { keepAwake } = useSettings();
  const running = state.stopwatch.running || state.pomodoro.running;

  // Kalıcı durumu yükle.
  useEffect(() => {
    let cancelled = false;
    loadJSON<PersistedState>(StorageKeys.timer).then((payload) => {
      if (!cancelled) dispatch({ type: 'hydrate', payload, now: Date.now() });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Çalışırken düzenli ilerlet.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  // İsteğe bağlı: ekran çalışma sırasında kapanmasın.
  useEffect(() => {
    if (!running || !keepAwake) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [running, keepAwake]);

  // Kaydetme: kullanıcı eylemlerinde hemen, tick'lerde en fazla 10 sn'de bir.
  const stateRef = useRef(state);
  const lastSavedAt = useRef(0);
  const lastSignature = useRef('');
  useEffect(() => {
    stateRef.current = state;
    if (!state.hydrated) return;
    const now = Date.now();
    // Tick dışındaki her değişiklik (başlat/duraklat/faz/hedef/mod/seans) imzayı değiştirir.
    const signature = [
      running,
      state.mode,
      state.targetMinutes,
      state.focusMinutes,
      state.restMinutes,
      state.autoStartRest,
      state.longBreakEnabled,
      state.longBreakMinutes,
      state.pomodoro.phase,
      state.stopwatch.elapsedMs === 0,
      state.sessions.length,
    ].join('|');
    const shouldSave =
      !running || signature !== lastSignature.current || now - lastSavedAt.current > 10_000;
    lastSignature.current = signature;
    if (shouldSave) {
      lastSavedAt.current = now;
      saveJSON(StorageKeys.timer, toPersisted(state));
    }
  }, [state, running]);

  // Ön plana dönünce anında yetiş, arka plana giderken kaydet.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        dispatch({ type: 'tick', now: Date.now() });
      } else if (stateRef.current.hydrated) {
        lastSavedAt.current = Date.now();
        saveJSON(StorageKeys.timer, toPersisted(stateRef.current));
      }
    });
    return () => sub.remove();
  }, []);

  // Faz bitişinde haptik geri bildirim.
  const phaseEventId = state.phaseEvent?.id;
  useEffect(() => {
    if (phaseEventId) haptics.success();
  }, [phaseEventId]);

  const actions = useMemo<TimerContextValue['actions']>(
    () => ({
      start: () => dispatch({ type: 'start', now: Date.now() }),
      pause: () => dispatch({ type: 'pause', now: Date.now() }),
      reset: () => dispatch({ type: 'reset', now: Date.now() }),
      skipPhase: () => dispatch({ type: 'skipPhase', now: Date.now() }),
      setMode: (mode) => dispatch({ type: 'setMode', mode }),
      setTarget: (minutes) => dispatch({ type: 'setTarget', minutes }),
      setPomodoroConfig: (config) => dispatch({ type: 'setPomodoroConfig', config }),
      deleteSession: (id) => dispatch({ type: 'deleteSession', id }),
      resetAllData: () => dispatch({ type: 'resetAllData' }),
      dismissPhaseEvent: () => dispatch({ type: 'dismissPhaseEvent' }),
    }),
    [],
  );

  const today = new Date();
  const todayKey = dayKey(today);
  const durationMs = currentDuration(state);

  const value: TimerContextValue = {
    hydrated: state.hydrated,
    mode: state.mode,
    running,
    targetMinutes: state.targetMinutes,
    todayFocusSeconds: Math.floor((state.focusLog[todayKey] ?? 0) / 1000),
    stopwatchSeconds: Math.floor(state.stopwatch.elapsedMs / 1000),
    pomodoro: {
      phase: state.pomodoro.phase,
      running: state.pomodoro.running,
      remainingSeconds: state.pomodoro.remainingMs / 1000,
      durationSeconds: durationMs / 1000,
      progress: Math.min(1, Math.max(0, 1 - state.pomodoro.remainingMs / durationMs)),
      completedToday: state.pomodoroLog[todayKey] ?? 0,
      pristine: state.pomodoro.remainingMs >= durationMs,
      focusMinutes: state.focusMinutes,
      restMinutes: state.restMinutes,
      autoStartRest: state.autoStartRest,
      longBreakEnabled: state.longBreakEnabled,
      longBreakMinutes: state.longBreakMinutes,
      isLongBreak: state.pomodoro.phase === 'rest' && state.pomodoro.long,
      endsAt:
        state.pomodoro.running && state.lastTickAt != null
          ? state.lastTickAt + state.pomodoro.remainingMs
          : null,
    },
    phaseEvent: state.phaseEvent,
    streak: computeStreak(state.focusLog, today),
    week: computeWeek(state.focusLog, today),
    records: {
      focusLog: state.focusLog,
      pomodoroLog: state.pomodoroLog,
      dailyTargets: state.dailyTargets,
      sessions: state.sessions,
      currentSession: state.currentSession,
    },
    actions,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

function toPersisted(state: TimerState): PersistedState {
  return {
    mode: state.mode,
    targetMinutes: state.targetMinutes,
    focusMinutes: state.focusMinutes,
    restMinutes: state.restMinutes,
    autoStartRest: state.autoStartRest,
    longBreakEnabled: state.longBreakEnabled,
    longBreakMinutes: state.longBreakMinutes,
    focusLog: state.focusLog,
    pomodoroLog: state.pomodoroLog,
    dailyTargets: state.dailyTargets,
    sessions: state.sessions,
    currentSession: state.currentSession,
    stopwatch: state.stopwatch,
    pomodoro: state.pomodoro,
    lastTickAt: state.lastTickAt,
  };
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer, <TimerProvider> içinde kullanılmalı');
  return ctx;
}
