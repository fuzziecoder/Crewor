export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailSendResult {
  id: string;
  to: string;
}

export interface EmailProvider {
  sendSingle(message: EmailMessage): Promise<EmailSendResult>;
}

/**
 * Sends transactional emails strictly one recipient per call so recipients are never exposed to each other.
 */
export async function sendIndividually(
  provider: EmailProvider,
  recipients: string[],
  buildMessage: (to: string) => Omit<EmailMessage, "to">
): Promise<EmailSendResult[]> {
  const uniqueRecipients = Array.from(new Set(recipients.map((r) => r.trim().toLowerCase()).filter(Boolean)));
  const results: EmailSendResult[] = [];
  for (const to of uniqueRecipients) {
    const msg = buildMessage(to);
    results.push(await provider.sendSingle({ to, ...msg }));
  }
  return results;
}
