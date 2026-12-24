"use client";

import { SEED_USERS } from "@/data/seed-v3";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import {
  readStorageJson,
  removeStorageKey,
  writeStorageJson,
} from "@/lib/storage/repository";
import type { CrmSession, CrmUserAccount } from "@/types/v3";

export interface LoginResult {
  readonly ok: boolean;
  readonly session?: CrmSession;
  readonly error?: string;
}

export function getStoredUsers(): readonly CrmUserAccount[] {
  ensureCrmV3Bootstrapped();
  const res = readStorageJson<readonly CrmUserAccount[]>(
    CRM_V3_STORAGE_KEYS.users,
    SEED_USERS,
  );
  const stored = Array.isArray(res.data) ? res.data : [];
  const existingUsernames = new Set(stored.map((u) => u.username.toLowerCase()));
  const missingDemoUsers = SEED_USERS.filter(
    (u) => u.isDemoAccount && !existingUsernames.has(u.username.toLowerCase()),
  );
  if (missingDemoUsers.length > 0) {
    const healed = [...stored, ...missingDemoUsers];
    writeStorageJson(CRM_V3_STORAGE_KEYS.users, healed);
    return healed;
  }
  return stored;
}

export function getActiveSession(): CrmSession | null {
  ensureCrmV3Bootstrapped();
  const res = readStorageJson<CrmSession | null>(
    CRM_V3_STORAGE_KEYS.session,
    null,
  );
  if (!res.data) {
    return null;
  }
  const expMs = Date.parse(res.data.expiresAt);
  if (!Number.isFinite(expMs) || expMs <= Date.now()) {
    removeStorageKey(CRM_V3_STORAGE_KEYS.session);
    return null;
  }
  return res.data;
}

/**
 * Demo-only client-side authentication against LocalStorage.
 * NOT production security — browser storage can be inspected or modified.
 */
export function authenticateDemoUser(params: {
  readonly identifier: string;
  readonly password: string;
  readonly rememberMe: boolean;
}): LoginResult {
  ensureCrmV3Bootstrapped();
  const identifier = params.identifier.trim().toLowerCase();
  const password = params.password;

  if (!identifier || !password) {
    return { ok: false, error: "Enter both username/email and password." };
  }

  const users = getStoredUsers();
  const matched = users.find(
    (u) =>
      u.username.toLowerCase() === identifier ||
      u.email.toLowerCase() === identifier,
  );

  if (!matched) {
    return { ok: false, error: "Invalid username, email, or password." };
  }

  if (matched.status !== "ACTIVE") {
    return {
      ok: false,
      error: "This account is deactivated. Contact an Administrator.",
    };
  }

  if (matched.demoPassword !== password) {
    return { ok: false, error: "Invalid username, email, or password." };
  }

  const now = new Date();
  const ttlMs = params.rememberMe
    ? 7 * 24 * 60 * 60 * 1000
    : 8 * 60 * 60 * 1000;
  const session: CrmSession = {
    userId: matched.id,
    employeeId: matched.employeeId,
    username: matched.username,
    email: matched.email,
    fullName: matched.fullName,
    role: matched.role,
    departmentId: matched.departmentId,
    initials: matched.initials,
    rememberMe: params.rememberMe,
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
  };

  writeStorageJson(CRM_V3_STORAGE_KEYS.session, session);
  return { ok: true, session };
}

export function clearActiveSession(): void {
  removeStorageKey(CRM_V3_STORAGE_KEYS.session);
}
