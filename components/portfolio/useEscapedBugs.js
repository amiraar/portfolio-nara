"use client";

import { useSyncExternalStore } from "react";
import { escapeReducer, initialEscape, readCaught } from "@/lib/escapedBugs";

// The hunt spans sections that share no parent of their own, so its state lives here. Only the
// caught bugs are kept in the browser: after a reload no hunt is running, and every demo is right.
const STORAGE_KEY = "nara-escaped-bugs";
const SERVER_STATE = initialEscape();
const listeners = new Set();
let state = null;

const read = () => (state ??= initialEscape(readCaught(localStorage.getItem(STORAGE_KEY))));

function dispatch(event) {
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

/** @returns {[import("@/lib/escapedBugs").Escape, typeof dispatch]} */
export function useEscapedBugs() {
  return [useSyncExternalStore(subscribe, read, () => SERVER_STATE), dispatch];
}
