"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getQueryClient } from "@/lib/query-client";
import { useUiStore } from "@/stores/ui-store";
import { NotificationToastViewport } from "./notification-toast-viewport";

interface AppProvidersProps {
  readonly children: ReactNode;
}

function ThemeSynchronizer() {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const resolvedTheme =
        theme === "system" ? (mediaQuery.matches ? "dark" : "light") : theme;
      root.classList.toggle("dark", resolvedTheme === "dark");
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  return null;
}

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(() => getQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeSynchronizer />
      <TooltipProvider delay={150}>
        {children}
        <NotificationToastViewport />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

