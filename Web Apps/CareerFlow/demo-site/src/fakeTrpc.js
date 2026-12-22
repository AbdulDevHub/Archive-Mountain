import { useMemo, useState, useSyncExternalStore } from "react";
import { mutations, queries, sendDueReminders } from "./api.js";
import { makeSampleData } from "./sampleData.js";

// Stands in for lib/trpc/client.ts: same hooks, but the data lives in this browser.
const KEY = "careerflow-demo";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? makeSampleData();
  } catch {
    return makeSampleData();
  }
}

let db = load();
let version = 0;
const listeners = new Set();

function changed() {
  version++;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Private windows can refuse storage; the demo still works until the tab closes
  }
  listeners.forEach((fn) => fn());
}

export function resetDemo() {
  db = makeSampleData();
  changed();
}

const checkReminders = () => sendDueReminders(db) && changed();
checkReminders();
setInterval(checkReminders, 5000);

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function useQuery(name, input, { enabled = true } = {}) {
  const seen = useSyncExternalStore(subscribe, () => version);
  const key = JSON.stringify(input);
  return useMemo(() => {
    if (!enabled) return { data: undefined, error: null, isLoading: false };
    try {
      // Copied, so screens get new objects after a change, as they would from a server
      return { data: structuredClone(queries[name](db, input)), error: null, isLoading: false };
    } catch (error) {
      return { data: undefined, error, isLoading: false };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, key, enabled, seen]);
}

function useMutation(name, { onSuccess } = {}) {
  const [state, setState] = useState({ data: undefined, error: null });
  return {
    ...state,
    isPending: false,
    reset: () => setState({ data: undefined, error: null }),
    mutate(input) {
      try {
        const data = structuredClone(mutations[name](db, input));
        setState({ data, error: null });
        changed();
        onSuccess?.(data);
      } catch (error) {
        setState({ data: undefined, error });
      }
    },
  };
}

// trpc.application.list.useQuery(input, options) → useQuery("application.list", input, options)
const nested = (leaf) => new Proxy({}, { get: (_, router) => new Proxy({}, { get: (_, call) => leaf(`${router}.${call}`) }) });

const calls = nested((name) => ({
  useQuery: (input, options) => useQuery(name, input, options),
  useMutation: (options) => useMutation(name, options),
}));
const utils = nested(() => ({ invalidate: async () => {} })); // every change already refreshes every screen

export const trpc = new Proxy({}, { get: (_, key) => (key === "useUtils" ? () => utils : calls[key]) });
