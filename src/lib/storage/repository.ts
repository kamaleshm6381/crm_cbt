"use client";

import type { z } from "zod";
import { CRM_V3_STORAGE_KEYS, type CrmV3StorageKey } from "./keys";

export interface StorageReadResult<T> {
  readonly ok: boolean;
  readonly data: T;
  readonly recovered: boolean;
  readonly error?: string;
}

export interface StorageWriteResult {
  readonly ok: boolean;
  readonly error?: string;
}

export function isBrowserStorageAvailable(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    const probeKey = "__screw_crm_probe__";
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function readStorageJson<T>(
  key: CrmV3StorageKey,
  fallback: T,
  schema?: z.ZodType<T>,
): StorageReadResult<T> {
  if (!isBrowserStorageAvailable()) {
    return { ok: true, data: fallback, recovered: false };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return { ok: true, data: fallback, recovered: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (schema) {
      const validated = schema.safeParse(parsed);
      if (!validated.success) {
        return {
          ok: false,
          data: fallback,
          recovered: true,
          error: `Validation failed for ${key}: ${validated.error.issues[0]?.message ?? "invalid payload"}`,
        };
      }
      return { ok: true, data: validated.data, recovered: false };
    }
    return { ok: true, data: parsed as T, recovered: false };
  } catch (err) {
    return {
      ok: false,
      data: fallback,
      recovered: true,
      error:
        err instanceof Error
          ? `Corrupted JSON in ${key}: ${err.message}`
          : `Corrupted JSON in ${key}`,
    };
  }
}

export function writeStorageJson<T>(
  key: CrmV3StorageKey,
  value: T,
): StorageWriteResult {
  if (!isBrowserStorageAvailable()) {
    return { ok: false, error: "Browser localStorage is unavailable." };
  }
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED");
    return {
      ok: false,
      error: isQuota
        ? `Storage quota exceeded while writing ${key}.`
        : err instanceof Error
          ? err.message
          : `Failed to write ${key}.`,
    };
  }
}

export function removeStorageKey(key: string): void {
  if (!isBrowserStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

export function subscribeToStorageKey(
  key: CrmV3StorageKey,
  onExternalChange: () => void,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handler = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      onExternalChange();
    }
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function exportAllV3StorageSnapshot(): Record<string, unknown> {
  if (!isBrowserStorageAvailable()) {
    return {};
  }
  const snapshot: Record<string, unknown> = {};
  for (const key of Object.values(CRM_V3_STORAGE_KEYS)) {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) {
      try {
        snapshot[key] = JSON.parse(raw);
      } catch {
        snapshot[key] = raw;
      }
    }
  }
  return snapshot;
}
