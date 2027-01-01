"use client";

import { useSyncExternalStore } from "react";
import { escapeReducer, initialEscape, isLoose, readCaught } from "@/lib/escapedBugs";

// The hunt spans sections that share no parent of their own, so its state lives here. Only the
// caught bugs are kept in the browser: after a reload no hunt is running, and every demo is right.
const STORAGE_KEY = "nara-escaped-bugs";
const SERVER_STATE = initialEscape();
const listeners = new Set();
let state = null;

const read = () => (state ??= initialEscape(readCaught(localStorage.getItem(STORAGE_KEY))));

/** @param {Parameters<typeof escapeReducer>[1]} event */
export function dispatch(event) {
  const before = read();
  state = escapeReducer(before, event);
  if (state === before) return;
  if (state.caught !== before.caught) localStorage.setItem(STORAGE_KEY, JSON.stringify(state.caught));
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * A value from the hunt's state. The component is drawn again only when that value changes, so
 * most of them ask for a string or a boolean: every place on the page reports itself on load.
 *
 * @template T
 * @param {(state: import("@/lib/escapedBugs").Escape) => T} select must not build a new object
 * @returns {T}
 */
export function useEscapedBugs(select = (now) => now) {
  return useSyncExternalStore(
    subscribe,
    () => select(read()),
    () => select(SERVER_STATE)
  );
}

/** Whether a bug is at work now. @param {string} id */
export const useLoose = (id) => useEscapedBugs((now) => isLoose(now, id));
