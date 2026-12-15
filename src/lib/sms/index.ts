import "server-only";

/**
 * Pluggable SMS delivery for OTPs and reminders.
 *
 * SMS_PROVIDER=console (default) prints messages to the server terminal, which is
 * what you want on a development machine. To go live, add a provider below
 * (for example Sparrow SMS or Aakash SMS in Nepal, MSG91 in India) and set
 * SMS_PROVIDER plus its API token in .env.local.
 */
export interface SmsProvider {
  send(to: string, message: string): Promise<void>;
}

const consoleProvider: SmsProvider = {
  async send(to, message) {
    console.log(`\n[sms → ${to}] ${message}\n`);
  },
};

const sparrowProvider: SmsProvider = {
  async send(to, message) {
    const token = process.env.SPARROW_SMS_TOKEN;
    const from = process.env.SPARROW_SMS_FROM;
    if (!token || !from) throw new Error("SPARROW_SMS_TOKEN and SPARROW_SMS_FROM must be set");
    const res = await fetch("https://api.sparrowsms.com/v2/sms/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, from, to: to.replace(/^\+977/, ""), text: message }),
    });
    if (!res.ok) throw new Error(`SMS failed: ${res.status}`);
  },
};

const providers: Record<string, SmsProvider> = { console: consoleProvider, sparrow: sparrowProvider };

export async function sendSms(to: string, message: string) {
  const p = providers[process.env.SMS_PROVIDER ?? "console"] ?? consoleProvider;
  await p.send(to, message);
}
