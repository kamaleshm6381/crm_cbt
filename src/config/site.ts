export const siteConfig = {
  name: "Code Blaza CRM",
  shortName: "Code Blaza",
  description:
    "Frontend CRM platform for managing leads, location discovery, calls, follow-ups, meetings, customers, quotations, employees, and reports.",
  locale: "en-US",
  currency: "USD",
} as const;

export type SiteConfig = typeof siteConfig;

