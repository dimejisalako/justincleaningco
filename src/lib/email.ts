import nodemailer, { type Transporter } from "nodemailer";

/**
 * Email through Zoho (or any SMTP server).
 *
 * Set in .env (or Vercel environment variables):
 *   SMTP_HOST=smtp.zoho.com
 *   SMTP_PORT=465
 *   SMTP_USER=bookings@justincleaningco.com
 *   SMTP_PASS=<Zoho app password>
 *   EMAIL_FROM="Justin Cleaning Co. <bookings@justincleaningco.com>"
 *
 * When SMTP_HOST is empty (local development), emails are printed to the console instead.
 */

export interface EmailMessage {
  to: string;
  cc?: string[];
  subject: string;
  text: string;
}

/** Who receives new booking and change notifications, and who is copied. */
export const BOOKING_NOTIFY_TO = process.env.BOOKING_NOTIFY_TO ?? "bookings@justincleaningco.com";
export const BOOKING_NOTIFY_CC = process.env.BOOKING_NOTIFY_CC ?? "info@justincleaningco.com";

function smtpConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transport: Transporter | null = null;

function getTransport(): Transporter {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 uses TLS from the start; 587 upgrades with STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transport;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!smtpConfigured()) {
    console.log("\n[email:dev] ----------------------------------------");
    console.log(`To: ${message.to}`);
    if (message.cc?.length) console.log(`Cc: ${message.cc.join(", ")}`);
    console.log(`Subject: ${message.subject}`);
    console.log(message.text);
    console.log("-----------------------------------------------------\n");
    return;
  }

  try {
    await getTransport().sendMail({
      from: process.env.EMAIL_FROM,
      to: message.to,
      cc: message.cc,
      subject: message.subject,
      text: message.text,
    });
  } catch (error) {
    // Never fail the customer's request because an email could not be sent. The error is logged.
    console.error("[email] Could not send email:", message.subject, error);
  }
}

/** Sends a notification to the bookings inbox, with info@ copied. */
export async function notifyBusiness(subject: string, text: string): Promise<void> {
  await sendEmail({ to: BOOKING_NOTIFY_TO, cc: [BOOKING_NOTIFY_CC], subject, text });
}
