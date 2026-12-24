"use client";

import { useEffect, useState } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface QuickDemoAccount {
  readonly label: string;
  readonly username: string;
  readonly password: string;
}

const QUICK_DEMO_ACCOUNTS: readonly QuickDemoAccount[] = [
  { label: "Admin", username: "admin", password: "Admin@123" },
  { label: "Sales Manager", username: "manager1", password: "Manager@123" },
  { label: "Lead Generator", username: "lead01", password: "Lead@123" },
  { label: "Telecaller", username: "telecaller01", password: "Tele@123" },
  { label: "Field Executive", username: "field01", password: "Field@123" },
  { label: "Dept. Specialist", username: "developer01", password: "Dev@123" },
];

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isReady, login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isReady && isAuthenticated) {
      router.replace("/admin" as Route);
    }
  }, [isReady, isAuthenticated, router]);

  async function handleCredentialSubmit(
    credIdentifier: string,
    credPassword: string,
  ) {
    setErrorMessage(null);
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 150));
    const res = await login({
      identifier: credIdentifier,
      password: credPassword,
      rememberMe,
    });
    if (!res.ok) {
      setErrorMessage(res.error ?? "Invalid credentials.");
      setSubmitting(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void handleCredentialSubmit(identifier, password);
  }

  function onQuickLogin(account: QuickDemoAccount) {
    setIdentifier(account.username);
    setPassword(account.password);
    void handleCredentialSubmit(account.username, account.password);
  }

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[1040px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-border/70 bg-white shadow-xl lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] dark:bg-card">
      {/* Left Brand Panel */}
      <section
        aria-label="Screw CRM Overview"
        className="relative flex min-w-0 flex-col justify-between gap-8 overflow-hidden bg-gradient-to-br from-[#0B1120] via-[#17153B] to-[#2E2978] p-7 text-white sm:p-9 lg:p-11"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-indigo-500/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-12 shrink-0 items-center justify-center rounded-lg bg-white px-3 py-1.5 shadow-md">
            <img
              src="/Screw CRM Logo.png"
              alt="Screw CRM Logo"
              className="h-9 w-auto max-w-[130px] object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="font-heading text-xl font-bold tracking-wide text-white">
              {siteConfig.name}
            </p>
            <p className="text-xs text-indigo-200/85">
              Enterprise Sales &amp; Operations CRM
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-5">
          <h1 className="font-heading text-2xl font-bold leading-snug text-white sm:text-3xl">
            Streamlined Lead, Meeting, Field &amp; Billing Workflows.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Role-scoped workspaces built for Indian B2B sales teams, department
            specialists, and field operations.
          </p>
          <ul className="hidden space-y-2.5 text-xs text-slate-200 md:block">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-indigo-300" />
              <span>Lead discovery, telecalling, and manager-approved conversions</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-indigo-300" />
              <span>Department meeting assignments with 2/day capacity control</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-indigo-300" />
              <span>Client contracts, INR milestone billing, and renewal tracking</span>
            </li>
          </ul>
        </div>

        <div className="relative z-10 hidden border-t border-white/15 pt-4 text-xs text-slate-300 md:block">
          <p className="font-semibold text-white">{siteConfig.companyCredit}</p>
        </div>
      </section>

      {/* Right Sign-In Panel */}
      <section
        aria-label="Sign in form"
        className="flex min-w-0 flex-col justify-center bg-white p-7 sm:p-9 lg:min-w-[380px] lg:p-11 dark:bg-card"
      >
        <div className="mx-auto w-full max-w-[400px] space-y-6">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Welcome back
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in to continue to {siteConfig.name}.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-identifier">Username or Email</Label>
              <Input
                id="login-identifier"
                type="text"
                autoComplete="username"
                placeholder="Enter username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={submitting}
                className="h-10 w-full"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative w-full">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  className="h-10 w-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <Checkbox
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                />
                <span>Remember me</span>
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Lock className="size-3" /> Demo Auth
              </span>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {errorMessage}
              </div>
            ) : null}

            <Button type="submit" className="h-10 w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          <div className="border-t border-border pt-4">
            <p className="mb-2.5 text-xs font-semibold text-muted-foreground">
              Quick Demo Login
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  disabled={submitting}
                  onClick={() => onQuickLogin(acc)}
                  className="flex items-center justify-between gap-1.5 rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:opacity-50"
                >
                  <span className="truncate">{acc.label}</span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {acc.username}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
