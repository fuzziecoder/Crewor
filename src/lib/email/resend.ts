import type { EmailMessage, EmailProvider, EmailSendResult } from "./index";

export class ResendEmailProvider implements EmailProvider {
  private readonly apiKey: string;
  private readonly from: string;

  constructor(
    apiKey: string = process.env.RESEND_API_KEY ?? "",
    from: string = process.env.EMAIL_FROM ?? "Crewor <no-reply@mail.crewor.in>"
  ) {
    this.apiKey = apiKey;
    this.from = from;
  }

  async sendSingle(message: EmailMessage): Promise<EmailSendResult> {
    if (!this.apiKey) {
      throw new Error("RESEND_API_KEY is not configured.");
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to], // strictly one recipient per API call
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Resend email failed (${res.status}): ${detail}`);
    }

    const data = (await res.json()) as { id: string };
    return { id: data.id, to: message.to };
  }
}
