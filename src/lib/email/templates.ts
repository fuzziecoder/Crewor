export type EmailTemplateSlug =
  | "selected"
  | "rejected"
  | "waitlisted"
  | "reminder"
  | "reporting"
  | "schedule_change"
  | "payment_update"
  | "certificate_ready";

export interface EmailTemplateDef {
  slug: EmailTemplateSlug;
  name: string;
  subject: string;
  body: string;
}

export const DEFAULT_EMAIL_TEMPLATES: EmailTemplateDef[] = [
  {
    slug: "selected",
    name: "Selected — Accept Offer",
    subject: "You're selected for {{event_name}} — {{role}}",
    body: "Hi {{worker_name}}, you've been selected for {{role}} at {{event_name}} on {{event_date}} (reporting {{reporting_time}}). Open Crewor to accept your offer and confirm your seat.",
  },
  {
    slug: "rejected",
    name: "Application Update",
    subject: "Update on your application for {{event_name}}",
    body: "Hi {{worker_name}}, thanks for applying for {{role}} at {{event_name}}. Positions are full for this shift — browse more verified opportunities on Crewor.",
  },
  {
    slug: "waitlisted",
    name: "Waitlisted",
    subject: "You're on the waitlist for {{event_name}}",
    body: "Hi {{worker_name}}, you're waitlisted for {{role}} at {{event_name}} on {{event_date}}. We'll notify you immediately if a spot opens.",
  },
  {
    slug: "reminder",
    name: "Event Reminder",
    subject: "Reminder: {{event_name}} on {{event_date}}",
    body: "Hi {{worker_name}}, reminder for your {{role}} shift at {{event_name}}. Please report by {{reporting_time}} with your Crewor QR pass.",
  },
  {
    slug: "reporting",
    name: "Reporting Instructions",
    subject: "Reporting instructions for {{event_name}}",
    body: "Hi {{worker_name}}, check your private event group for gate details, dress code, and map link before {{reporting_time}} on {{event_date}}.",
  },
  {
    slug: "schedule_change",
    name: "Schedule Change",
    subject: "Schedule update: {{event_name}}",
    body: "Hi {{worker_name}}, timings for {{event_name}} ({{role}}) have been updated to {{reporting_time}} on {{event_date}}. Please check Crewor for full details.",
  },
  {
    slug: "payment_update",
    name: "Payment Status Update",
    subject: "Payment update for {{event_name}}",
    body: "Hi {{worker_name}}, your payment record for {{role}} at {{event_name}} has been updated. View the status or raise a dispute inside Crewor.",
  },
  {
    slug: "certificate_ready",
    name: "Certificate Ready",
    subject: "Your verified certificate for {{event_name}} is ready",
    body: "Hi {{worker_name}}, your participation certificate for {{event_name}} on {{event_date}} is now available in your Crewor Work Passport.",
  },
];

export function renderEmailTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => variables[key] ?? "");
}
