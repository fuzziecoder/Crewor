import { describe, expect, it, vi } from "vitest";
import type { EmailMessage, EmailProvider } from "@/lib/email";
import {
  formatUserAgentSummary,
  renderCreworEmailHtml,
  sendAgencyVerifiedEmail,
  sendEventPublishedAgencyEmail,
  sendEventSelectionOfferEmail,
  sendNewApplicantAlertEmails,
  sendNewLoginAlertEmail,
  sendWelcomeOrganisationEmail,
  sendWelcomeVolunteerEmail,
} from "@/lib/email/notifications";

function makeMockProvider() {
  const sent: EmailMessage[] = [];
  const provider: EmailProvider = {
    sendSingle: vi.fn(async (msg: EmailMessage) => {
      sent.push(msg);
      return { id: `msg-${sent.length}`, to: msg.to };
    }),
  };
  return { provider, sent };
}

describe("Crewor Resend HTML email templates", () => {
  it("renders all 7 Resend templates with zero leftover placeholders", async () => {
    const { provider, sent } = makeMockProvider();

    await sendWelcomeVolunteerEmail({
      to: "worker@example.com",
      name: "Aarav",
      appUrl: "https://crewor.in/events",
      provider,
    });
    await sendWelcomeOrganisationEmail({
      to: "agency@example.com",
      name: "Meera",
      orgName: "Kaveri Events",
      agencyUrl: "https://crewor.in/agency",
      provider,
    });
    await sendNewLoginAlertEmail({
      to: "worker@example.com",
      name: "Aarav",
      device: "Chrome on Windows",
      resetUrl: "https://crewor.in/forgot-password",
      provider,
    });
    await sendEventSelectionOfferEmail({
      to: "worker@example.com",
      name: "Aarav",
      eventTitle: "Chennai Summit",
      roleTitle: "Stage Runner",
      dateLabel: "15 Jan 2027 · 09:00 – 18:00",
      venue: "Trade Centre, Chennai",
      payLabel: "₹1,200",
      offerUrl: "https://crewor.in/events/abc/group",
      provider,
    });
    await sendNewApplicantAlertEmails({
      recipients: [
        { to: "owner@example.com", name: "Meera" },
        { to: "recruiter@example.com", name: "Raj" },
      ],
      applicantName: "Aarav",
      applicantCity: "Chennai",
      eventTitle: "Chennai Summit",
      roleTitle: "Stage Runner",
      rosterUrl: "https://crewor.in/agency/events/abc?tab=applications",
      provider,
    });
    await sendEventPublishedAgencyEmail({
      to: "owner@example.com",
      name: "Meera",
      eventTitle: "Chennai Summit",
      roleTitle: "Stage Runner",
      dateLabel: "15 Jan 2027 · 09:00 – 18:00",
      headcount: 15,
      eventUrl: "https://crewor.in/agency/events/abc",
      provider,
    });
    await sendAgencyVerifiedEmail({
      to: "owner@example.com",
      name: "Meera",
      orgName: "Kaveri Events",
      agencyUrl: "https://crewor.in/agency",
      provider,
    });

    expect(sent).toHaveLength(8);
    for (const msg of sent) {
      expect(msg.html).not.toMatch(/\{\{[a-z0-9_.]+\}\}/i);
      expect(msg.text).toBeTruthy();
    }
  });

  it("escapes HTML injection and blocks javascript: CTA URLs", () => {
    const html = renderCreworEmailHtml("welcomeVolunteer", {
      name: `<script>alert("xss")</script>`,
      login_time: "2 Jan 2027, 10:00 PM IST",
      app_url: "javascript:alert(1)",
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    expect(html).not.toContain("javascript:alert(1)");
    expect(html).toContain(`href="https://crewor.in"`);
  });

  it("sends bulk applicant alerts strictly one recipient per call without exposing addresses", async () => {
    const { provider, sent } = makeMockProvider();

    const res = await sendNewApplicantAlertEmails({
      recipients: [
        { to: "Owner@Example.com", name: "Meera" },
        { to: "owner@example.com", name: "Duplicate" },
        { to: "ops@example.com", name: "Kiran" },
        { to: "gone@deleted.crewor.local", name: "Deleted" },
      ],
      applicantName: "Priya",
      applicantCity: "Bengaluru",
      eventTitle: "Tech Expo",
      roleTitle: "Hospitality",
      rosterUrl: "https://crewor.in/agency/events/xyz?tab=applications",
      provider,
    });

    expect(res.sent).toBe(2);
    expect(sent.map((m) => m.to)).toEqual(["owner@example.com", "ops@example.com"]);
    expect(sent[0]!.html).not.toContain("ops@example.com");
    expect(sent[1]!.html).not.toContain("owner@example.com");
  });

  it("skips deleted placeholder accounts safely without throwing", async () => {
    const { provider, sent } = makeMockProvider();
    const res = await sendWelcomeVolunteerEmail({
      to: "user-123@deleted.crewor.local",
      name: "Deleted User",
      appUrl: "https://crewor.in/events",
      provider,
    });
    expect(res).toEqual({ ok: false, skipped: true });
    expect(sent).toHaveLength(0);
  });

  it("formats browser/OS summary strings from user-agent headers", () => {
    expect(
      formatUserAgentSummary(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
      )
    ).toBe("Chrome on Windows");
    expect(
      formatUserAgentSummary(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1"
      )
    ).toBe("Safari on iOS");
    expect(formatUserAgentSummary(null)).toBe("Web browser");
  });

  it("rewrites brand logo URLs only for non-localhost HTTPS production domains", () => {
    const prodHtml = renderCreworEmailHtml(
      "welcomeOrganisation",
      {
        name: "Meera",
        org_name: "Kaveri",
        login_time: "Now",
        agency_url: "https://app.crewor.in/agency",
      },
      { baseUrl: "https://app.crewor.in" }
    );
    expect(prodHtml).toContain("https://app.crewor.in/brand/crewor-wordmark-light.png");

    const localHtml = renderCreworEmailHtml(
      "welcomeOrganisation",
      {
        name: "Meera",
        org_name: "Kaveri",
        login_time: "Now",
        agency_url: "http://localhost:3000/agency",
      },
      { baseUrl: "http://localhost:3000" }
    );
    expect(localHtml).toContain("https://crewor.in/brand/crewor-wordmark-light.png");
  });
});
