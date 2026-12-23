import type { Metadata } from "next";
import { TypographyPreviewView } from "./_components/TypographyPreviewView";

export const metadata: Metadata = {
  title: "Typography Preview — Geist Sans & Geist Mono",
  description:
    "Stage 1 typography preview for Code Baza CRM using Geist Sans and Geist Mono.",
};

export default function TypographyPreviewPage() {
  return <TypographyPreviewView />;
}
