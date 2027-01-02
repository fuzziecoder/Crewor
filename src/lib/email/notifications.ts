import { CREWOR_EMAIL_HTML, type CreworEmailTemplateKey } from "./html-templates";
import { sendIndividually, type EmailProvider } from "./index";
import { ResendEmailProvider } from "./resend";

export function escapeEmailHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHref(url: string, fallback = "https://crewor.in"): string {
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return fallback;
}

function formatIstTimestamp(date: Date = new Date()): string {
  try {
    return (
      new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(date) + " IST"
    );
  } catch {
    return date.toISOString();
  }
}

export function formatUserAgentSummary(userAgent: string | null | undefined): string {
  if (!userAgent) return "Web browser";
  const ua = userAgent.toLowerCase();
  const browser = ua.includes("edg/")
    ? "Edge"
    : ua.includes("chrome/") || ua.includes("crios/")
    ? "Chrome"
    : ua.includes("firefox/") || ua.includes("fxios/")
    ? "Firefox"
    : ua.includes("safari/")
    ? "Safari"
    : "Browser";
  const os = ua.includes("iphone") || ua.includes("ipad")
    ? "iOS"
    : ua.includes("android")
    ? "Android"
    : ua.includes("windows")
    ? "Windows"
    : ua.includes("mac os") || ua.includes("macintosh")
    ? "macOS"
    : ua.includes("linux")
    ? "Linux"
    : "Device";
  return `${browser} on ${os}`;
}

export function renderCreworEmailHtml(
  templateKey: CreworEmailTemplateKey,
  variables: Record<string, string>,
  options?: { baseUrl?: string }
): string {
  let html: string = CREWOR_EMAIL_HTML[templateKey];

  // If the app is running on a real public HTTPS origin, point brand logos there.
  const baseUrl = options?.baseUrl?.trim().replace(/\/+$/, "");
  if (
    baseUrl &&
    baseUrl.startsWith("https://") &&
    !baseUrl.includes("localhost") &&
    !baseUrl.includes("127.0.0.1")
  ) {
    html = html.replaceAll("https://crewor.in/brand/", `${baseUrl}/brand/`);
  }

  for (const [key, rawValue] of Object.entries(variables)) {
    const safeValue = key.endsWith("_url")
      ? escapeEmailHtml(sanitizeHref(rawValue))
      : escapeEmailHtml(rawValue);
    html = html.replaceAll(`{{${key}}}`, safeValue);
  }

  // Strip any unexpected leftover template placeholders so raw braces never reach inboxes.
  html = html.replace(/\{\{[a-z0-9_]+\}\}/gi, "");
  return html;
}

function getProvider(override?: EmailProvider): EmailProvider | null {
  if (override) return override;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  const from = process.env.EMAIL_FROM?.trim() || "Crewor <no-reply@mail.crewor.in>";
  return new ResendEmailProvider(apiKey, from);
}

async function safeSendOne(params: {
  to: string;
  subject: string;
  templateKey: CreworEmailTemplateKey;
  variables: Record<string, string>;
  text: string;
  baseUrl?: string;
  provider?: EmailProvider;
}): Promise<{ ok: boolean; skipped?: boolean }> {
  const cleanTo = params.to.trim().toLowerCase();
  if (!cleanTo || !cleanTo.includes("@") || cleanTo.endsWith("@deleted.crewor.local")) {
    return { ok: false, skipped: true };
  }

  const provider = getProvider(params.provider);
  if (!provider) {
    return { ok: false, skipped: true };
  }

  try {
    const html = renderCreworEmailHtml(params.templateKey, params.variables, {
      baseUrl: params.baseUrl,
    });
    await provider.sendSingle({
      to: cleanTo,
      subject: params.subject,
      html,
      text: params.text,
    });
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message.slice(0, 120) : "unknown error";
    console.warn(`[email] failed (${params.templateKey}):`, message);
    return { ok: false };
  }
}

export async function sendWelcomeVolunteerEmail(params: {
  to: string;
  name: string;
  appUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const name = params.name.trim() || "Crew Member";
  return safeSendOne({
    to: params.to,
    subject: `Welcome to Crewor, ${name}! Find your next shift`,
    templateKey: "welcomeVolunteer",
    variables: {
      name,
      login_time: formatIstTimestamp(),
      app_url: params.appUrl,
    },
    text: `Welcome to Crewor, ${name}! Your crew account is ready. Browse verified events at ${params.appUrl}`,
    baseUrl: params.baseUrl,
    provider: params.provider,
  });
}

export async function sendWelcomeOrganisationEmail(params: {
  to: string;
  name: string;
  orgName: string;
  agencyUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const name = params.name.trim() || "Organiser";
  const orgName = params.orgName.trim() || "your organisation";
  return safeSendOne({
    to: params.to,
    subject: `Welcome to Crewor for Organisations, ${orgName}`,
    templateKey: "welcomeOrganisation",
    variables: {
      name,
      org_name: orgName,
      login_time: formatIstTimestamp(),
      agency_url: params.agencyUrl,
    },
    text: `Welcome to Crewor for Organisations, ${name}! ${orgName} is registered and pending verification. Open your workspace at ${params.agencyUrl}`,
    baseUrl: params.baseUrl,
    provider: params.provider,
  });
}

export async function sendNewLoginAlertEmail(params: {
  to: string;
  name: string;
  device: string;
  resetUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const name = params.name.trim() || "there";
  const time = formatIstTimestamp();
  return safeSendOne({
    to: params.to,
    subject: "New sign-in to your Crewor account",
    templateKey: "newLoginAlert",
    variables: {
      name,
      email: params.to,
      device: params.device,
      time,
      reset_url: params.resetUrl,
    },
    text: `Hi ${name}, we noticed a new sign-in to ${params.to} on ${params.device} at ${time}. If this wasn't you, reset your password at ${params.resetUrl}`,
    baseUrl: params.baseUrl,
    provider: params.provider,
  });
}

export async function sendEventSelectionOfferEmail(params: {
  to: string;
  name: string;
  eventTitle: string;
  roleTitle: string;
  dateLabel: string;
  venue: string;
  payLabel: string;
  offerUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const name = params.name.trim() || "Crew Member";
  return safeSendOne({
    to: params.to,
    subject: `You're selected for ${params.eventTitle}!`,
    templateKey: "eventSelectionOffer",
    variables: {
      name,
      event_title: params.eventTitle,
      role_title: params.roleTitle,
      date_label: params.dateLabel,
      venue: params.venue,
      pay_label: params.payLabel,
      offer_url: params.offerUrl,
    },
    text: `Hi ${name}, you're selected for ${params.roleTitle} at ${params.eventTitle} (${params.dateLabel}, ${params.venue}). Pay/benefits: ${params.payLabel}. View details at ${params.offerUrl}`,
    baseUrl: params.baseUrl,
    provider: params.provider,
  });
}

export async function sendNewApplicantAlertEmails(params: {
  recipients: Array<{ to: string; name?: string }>;
  applicantName: string;
  applicantCity: string;
  eventTitle: string;
  roleTitle: string;
  rosterUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const provider = getProvider(params.provider);
  if (!provider || params.recipients.length === 0) return { sent: 0, skipped: true };

  const nameByEmail = new Map<string, string>();
  const emails: string[] = [];
  for (const r of params.recipients) {
    const clean = r.to.trim().toLowerCase();
    if (!clean || !clean.includes("@") || clean.endsWith("@deleted.crewor.local")) continue;
    emails.push(clean);
    nameByEmail.set(clean, r.name?.trim() || "Organiser");
  }

  if (emails.length === 0) return { sent: 0, skipped: true };

  try {
    const results = await sendIndividually(provider, emails, (to) => {
      const recipientName = nameByEmail.get(to) ?? "Organiser";
      return {
        subject: `New application for ${params.eventTitle}`,
        html: renderCreworEmailHtml(
          "newApplicantAlert",
          {
            name: recipientName,
            applicant_name: params.applicantName,
            applicant_city: params.applicantCity,
            event_title: params.eventTitle,
            role_title: params.roleTitle,
            roster_url: params.rosterUrl,
          },
          { baseUrl: params.baseUrl }
        ),
        text: `Hi ${recipientName}, ${params.applicantName} (${params.applicantCity}) applied for ${params.roleTitle} at ${params.eventTitle}. Review at ${params.rosterUrl}`,
      };
    });
    return { sent: results.length, skipped: false };
  } catch (err) {
    const message = err instanceof Error ? err.message.slice(0, 120) : "unknown error";
    console.warn("[email] failed (newApplicantAlert):", message);
    return { sent: 0, skipped: false };
  }
}

export async function sendEventPublishedAgencyEmail(params: {
  to: string;
  name: string;
  eventTitle: string;
  roleTitle: string;
  dateLabel: string;
  headcount: number | string;
  eventUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const name = params.name.trim() || "Organiser";
  return safeSendOne({
    to: params.to,
    subject: `${params.eventTitle} is now live on Crewor`,
    templateKey: "eventPublishedAgency",
    variables: {
      name,
      event_title: params.eventTitle,
      role_title: params.roleTitle,
      date_label: params.dateLabel,
      headcount: String(params.headcount),
      event_url: params.eventUrl,
    },
    text: `Hi ${name}, ${params.eventTitle} (${params.roleTitle}, ${params.headcount} spots, ${params.dateLabel}) is now live on Crewor. Manage it at ${params.eventUrl}`,
    baseUrl: params.baseUrl,
    provider: params.provider,
  });
}

export async function sendAgencyVerifiedEmail(params: {
  to: string;
  name: string;
  orgName: string;
  agencyUrl: string;
  baseUrl?: string;
  provider?: EmailProvider;
}) {
  const name = params.name.trim() || "Organiser";
  return safeSendOne({
    to: params.to,
    subject: `${params.orgName} is now verified on Crewor!`,
    templateKey: "agencyVerified",
    variables: {
      name,
      org_name: params.orgName,
      agency_url: params.agencyUrl,
    },
    text: `Hi ${name}, great news! ${params.orgName} is now verified on Crewor. You can publish events live at ${params.agencyUrl}`,
    baseUrl: params.baseUrl,
    provider: params.provider,
  });
}
