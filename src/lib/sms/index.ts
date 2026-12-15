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
  /** `otp` is set when the message is a login/verification code. */
  send(to: string, message: string, otp?: string): Promise<void>;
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

/** Turns a stored phone (98XXXXXXXX or +97798XXXXXXXX) into WhatsApp's digits-only international form. */
export function toWhatsAppNumber(phone: string, defaultCountry = process.env.WHATSAPP_DEFAULT_COUNTRY ?? "977") {
  if (phone.startsWith("+")) return phone.slice(1);
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length <= 10 ? defaultCountry + digits : digits;
}

/**
 * WhatsApp Business Cloud API (Meta).
 * Codes go out as an approved "authentication" template with a copy-code button,
 * which WhatsApp allows at any time. Other messages go out as plain text, which
 * WhatsApp only delivers if the customer messaged the business in the last 24 hours.
 */
const whatsappProvider: SmsProvider = {
  async send(to, message, otp) {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !phoneId) throw new Error("WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID must be set");
    const version = process.env.WHATSAPP_API_VERSION ?? "v23.0";
    const template = process.env.WHATSAPP_OTP_TEMPLATE;
    const recipient = toWhatsAppNumber(to);

    const body =
      otp && template
        ? {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: recipient,
            type: "template",
            template: {
              name: template,
              language: { code: process.env.WHATSAPP_OTP_LANGUAGE ?? "en_US" },
              components: [
                { type: "body", parameters: [{ type: "text", text: otp }] },
                { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: otp }] },
              ],
            },
          }
        : { messaging_product: "whatsapp", recipient_type: "individual", to: recipient, type: "text", text: { body: message } };

    const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      // Log Meta's error (no secrets in it) so failures show up in the Vercel logs.
      console.error(`[whatsapp] send failed ${res.status}: ${(await res.text()).slice(0, 500)}`);
      throw new Error("We couldn't send the WhatsApp message. Please try again in a minute.");
    }
  },
};

const providers: Record<string, SmsProvider> = {
  console: consoleProvider,
  sparrow: sparrowProvider,
  whatsapp: whatsappProvider,
};

export async function sendSms(to: string, message: string, otp?: string) {
  const p = providers[process.env.SMS_PROVIDER ?? "console"] ?? consoleProvider;
  await p.send(to, message, otp);
}
