"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  canAccessRoute,
  CRM_ROLE_HOME_ROUTE,
  getDataVisibilityScope,
  hasModuleAccess,
  hasPermission,
  type CrmModule,
  type CrmPermission,
  type DataVisibilityScope,
} from "@/config/permissions";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { subscribeToStorageKey } from "@/lib/storage/repository";
import type { CrmSession } from "@/types/v3";
import {
  authenticateDemoUser,
  clearActiveSession,
  getActiveSession,
  type LoginResult,
} from "../services/auth.service";

const SESSION_LOCAL_EVENT = "screw-crm-session-change";

function subscribeSession(onStoreChange: () => void): () => void {
  const unsubStorage = subscribeToStorageKey(
    CRM_V3_STORAGE_KEYS.session,
    onStoreChange,
  );
  if (typeof window === "undefined") {
    return unsubStorage;
  }
  window.addEventListener(SESSION_LOCAL_EVENT, onStoreChange);
  return () => {
    unsubStorage();
    window.removeEventListener(SESSION_LOCAL_EVENT, onStoreChange);
  };
}

let cachedRawSession: string | null | undefined;
let cachedParsedSession: CrmSession | null = null;

function getSessionSnapshot(): CrmSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(CRM_V3_STORAGE_KEYS.session);
  if (raw === cachedRawSession) {
    return cachedParsedSession;
  }
  cachedRawSession = raw;
  cachedParsedSession = getActiveSession();
  return cachedParsedSession;
}

function getServerSessionSnapshot(): CrmSession | null {
  return null;
}

function emitSessionChange(): void {
  cachedRawSession = undefined;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_LOCAL_EVENT));
  }
}

export function useAuth() {
  const router = useRouter();
  const session = useSyncExternalStore(
    subscribeSession,
    getSessionSnapshot,
    getServerSessionSnapshot,
  );
  const isReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const login = useCallback(
    async (params: {
      readonly identifier: string;
      readonly password: string;
      readonly rememberMe: boolean;
    }): Promise<LoginResult> => {
      const result = authenticateDemoUser(params);
      if (result.ok && result.session) {
        emitSessionChange();
        const target = CRM_ROLE_HOME_ROUTE[result.session.role] ?? "/admin";
        router.replace(target as Route);
      }
      return result;
    },
    [router],
  );

  const logout = useCallback(() => {
    clearActiveSession();
    emitSessionChange();
    router.replace("/login" as Route);
  }, [router]);

  const can = useCallback(
    (module: CrmModule, permission: CrmPermission): boolean => {
      if (!session) return false;
      return hasPermission(session.role, module, permission);
    },
    [session],
  );

  const canViewModule = useCallback(
    (module: CrmModule): boolean => {
      if (!session) return false;
      return hasModuleAccess(session.role, module);
    },
    [session],
  );

  const scope = useCallback(
    (module: CrmModule): DataVisibilityScope => {
      if (!session) return "OWN";
      return getDataVisibilityScope(session.role, module);
    },
    [session],
  );

  const canVisitRoute = useCallback(
    (pathname: string): boolean => {
      if (!session) return false;
      return canAccessRoute(session.role, pathname);
    },
    [session],
  );

  return {
    session,
    isAuthenticated: Boolean(session),
    isReady,
    login,
    logout,
    can,
    canViewModule,
    scope,
    canVisitRoute,
  };
}
