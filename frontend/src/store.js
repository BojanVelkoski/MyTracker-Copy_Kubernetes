// Shared state for calendar days and their pictures, so the same day open in the
// calendar and in a notebook tab always shows the same data.
import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';

const listeners = new Set();
const days = new Map(); // date -> { data }
const images = new Map(); // date -> { list }
const saveTimers = new Map();
let dates = []; // dates that have content, newest first
let saveState = 'idle'; // idle | saving | saved | error
let inflight = 0;

function setSaveState(next) {
  if (saveState !== next) {
    saveState = next;
    emit();
  }
}

export function useSaveState() {
  return useSyncExternalStore(subscribe, () => saveState);
}

function emit() {
  listeners.forEach((l) => l());
}
function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function resetStore() {
  flushAll();
  days.clear();
  images.clear();
  dates = [];
  emit();
}

export async function refreshDates() {
  try {
    dates = await api.dates();
    emit();
  } catch { /* not logged in */ }
}

export function useDates() {
  return useSyncExternalStore(subscribe, () => dates);
}

async function loadDay(date) {
  days.set(date, { data: null });
  try {
    const data = await api.getDay(date);
    // keep local edits if the user typed before the load finished
    if (!days.get(date)?.data) days.set(date, { data });
  } catch {
    days.delete(date);
  }
  emit();
}

function save(date) {
  saveTimers.delete(date);
  const entry = days.get(date);
  if (!entry?.data) return Promise.resolve();
  inflight++;
  return api.putDay(date, entry.data)
    .then(() => {
      inflight--;
      if (!inflight && !saveTimers.size) setSaveState('saved');
      refreshDates();
    })
    .catch(() => {
      inflight--;
      setSaveState('error');
    });
}

function flushAll() {
  for (const [date, t] of saveTimers) {
    clearTimeout(t);
    save(date);
  }
}
window.addEventListener('beforeunload', flushAll);

export function updateDay(date, patch) {
  const old = days.get(date)?.data || { date, notes: '', meals: [], supplements: [] };
  days.set(date, { data: { ...old, ...patch } });
  saveState = 'saving';
  emit();
  clearTimeout(saveTimers.get(date));
  saveTimers.set(date, setTimeout(() => save(date), 500));
}

/** Returns [day, update(patch)]; day is null while loading. */
export function useDay(date) {
  const entry = useSyncExternalStore(subscribe, () => days.get(date));
  useEffect(() => {
    if (!days.has(date)) loadDay(date);
  }, [date]);
  return [entry?.data ?? null, (patch) => updateDay(date, patch)];
}

async function loadImages(date) {
  images.set(date, { list: images.get(date)?.list ?? null });
  try {
    images.set(date, { list: await api.dayImages(date) });
  } catch {
    images.delete(date);
  }
  emit();
}

export function useDayImages(date) {
  const entry = useSyncExternalStore(subscribe, () => images.get(date));
  useEffect(() => {
    if (!images.has(date)) loadImages(date);
  }, [date]);
  return entry?.list ?? [];
}

export async function addDayImages(date, files) {
  await api.uploadImages(files, { date });
  await loadImages(date);
  refreshDates();
}

export async function removeDayImage(date, id) {
  await api.deleteImage(id);
  await loadImages(date);
  refreshDates();
}
