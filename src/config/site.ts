export const siteConfig = {
  name: "Screw CRM",
  shortName: "Screw CRM",
  companyCredit: "Designed & Developed by Code Blaza Technology",
  description:
    "Department-based enterprise CRM platform for leads, location discovery, calls, follow-ups, meetings, field operations, pipeline, clients, billing, and performance.",
  locale: "en-IN",
  currency: "INR",
} as const;

export type SiteConfig = typeof siteConfig;
