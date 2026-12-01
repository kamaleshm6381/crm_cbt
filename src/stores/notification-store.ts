"use client";

import { create } from "zustand";

export type NotificationTone = "success" | "info" | "warning" | "error";

export type NotificationCategory =
  | "lead_crud"
  | "call_action"
  | "follow_up"
  | "meeting"
  | "location_explorer"
  | "employee"
  | "sales_pipeline"
  | "client_billing";

export interface CrmNotificationItem {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly tone: NotificationTone;
  readonly category: NotificationCategory;
  readonly createdAt: string;
  readonly read: boolean;
  readonly actionLabel?: string;
  readonly actionHref?: string;
}

export interface NotifyCrmInput {
  readonly title: string;
  readonly message: string;
  readonly tone?: NotificationTone;
  readonly category: NotificationCategory;
  readonly actionLabel?: string;
  readonly actionHref?: string;
}

interface NotificationStoreState {
  readonly notifications: readonly CrmNotificationItem[];
  readonly toasts: readonly CrmNotificationItem[];
  readonly notify: (input: NotifyCrmInput) => string;
  readonly dismissToast: (id: string) => void;
  readonly markAsRead: (id: string) => void;
  readonly markAllRead: () => void;
  readonly clearNotifications: () => void;
}

const MAX_FEED_ITEMS = 40;
const MAX_VISIBLE_TOASTS = 4;
let notificationSequence = 0;

export const useNotificationStore = create<NotificationStoreState>()((set) => ({
  notifications: [],
  toasts: [],
  notify: (input) => {
    notificationSequence += 1;
    const item: CrmNotificationItem = {
      id: `notif-${notificationSequence}`,
      title: input.title,
      message: input.message,
      tone: input.tone ?? "info",
      category: input.category,
      createdAt: new Date().toISOString(),
      read: false,
      actionLabel: input.actionLabel,
      actionHref: input.actionHref,
    };

    set((state) => ({
      notifications: [item, ...state.notifications].slice(0, MAX_FEED_ITEMS),
      toasts: [item, ...state.toasts].slice(0, MAX_VISIBLE_TOASTS),
    }));

    return item.id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    })),
  markAsRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((item) => ({
        ...item,
        read: true,
      })),
    })),
  clearNotifications: () =>
    set({
      notifications: [],
      toasts: [],
    }),
}));

export function notifyCrm(input: NotifyCrmInput): string {
  return useNotificationStore.getState().notify(input);
}

