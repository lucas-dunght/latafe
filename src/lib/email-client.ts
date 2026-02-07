/**
 * Email Client — Send notifications via Resend or SMTP (Nodemailer)
 * Provider chosen from SystemConfig or env vars
 * Graceful fallback if not configured
 */

import { prisma } from "./prisma";

interface EmailSendResult {
  success: boolean;
  error?: string;
}

class EmailClient {
  private async getConfig(): Promise<{
    provider: "resend" | "smtp";
    fromEmail: string;
    fromName: string;
    resendApiKey?: string;
    smtpHost?: string;
    smtpPort?: number;
    smtpUser?: string;
    smtpPass?: string;
    smtpSecure?: boolean;
  } | null> {
    const keys = [
      "email_provider",
      "email_from",
      "email_from_name",
      "resend_api_key",
      "smtp_host",
      "smtp_port",
      "smtp_user",
      "smtp_pass",
      "smtp_secure",
    ];
    const configs = await prisma.systemConfig.findMany({
      where: { key: { in: keys } },
    });
    const map = new Map(configs.map((c) => [c.key, c.value]));

    const provider = (map.get("email_provider") || "resend") as "resend" | "smtp";
    const fromEmail = map.get("email_from") || process.env.EMAIL_FROM || "";
    const fromName = map.get("email_from_name") || process.env.EMAIL_FROM_NAME || "Latafe";

    if (provider === "resend") {
      const resendApiKey = map.get("resend_api_key") || process.env.RESEND_API_KEY || "";
      if (!resendApiKey || !fromEmail) return null;
      return { provider, fromEmail, fromName, resendApiKey };
    } else {
      const smtpHost = map.get("smtp_host") || process.env.SMTP_HOST || "";
      const smtpPort = parseInt(map.get("smtp_port") || process.env.SMTP_PORT || "587");
      const smtpUser = map.get("smtp_user") || process.env.SMTP_USER || "";
      const smtpPass = map.get("smtp_pass") || process.env.SMTP_PASS || "";
      const smtpSecure = (map.get("smtp_secure") || process.env.SMTP_SECURE) === "true";
      if (!smtpHost || !smtpUser) return null;
      return { provider, fromEmail, fromName, smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure };
    }
  }

  async sendEmail(
    to: string,
    subject: string,
    htmlBody: string
  ): Promise<EmailSendResult> {
    const config = await this.getConfig();
    if (!config) {
      console.log("Email not configured, skipping");
      return { success: false, error: "Not configured" };
    }

    if (config.provider === "resend") {
      return this.sendViaResend(config.resendApiKey!, config.fromEmail, config.fromName, to, subject, htmlBody);
    } else {
      return this.sendViaSMTP(config, to, subject, htmlBody);
    }
  }

  private async sendViaResend(
    apiKey: string,
    fromEmail: string,
    fromName: string,
    to: string,
    subject: string,
    html: string
  ): Promise<EmailSendResult> {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(apiKey);
      const result = await resend.emails.send({
        from: `${fromName} <${fromEmail}>`,
        to,
        subject,
        html,
      });
      if (result.error) {
        return { success: false, error: result.error.message };
      }
      return { success: true };
    } catch (error) {
      console.error("Resend error:", error);
      return { success: false, error: "Resend send failed" };
    }
  }

  private async sendViaSMTP(
    config: {
      fromEmail: string;
      fromName: string;
      smtpHost?: string;
      smtpPort?: number;
      smtpUser?: string;
      smtpPass?: string;
      smtpSecure?: boolean;
    },
    to: string,
    subject: string,
    html: string
  ): Promise<EmailSendResult> {
    try {
      const nodemailer = await import("nodemailer");
      const transport = nodemailer.createTransport({
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpSecure,
        auth: {
          user: config.smtpUser,
          pass: config.smtpPass,
        },
      });
      await transport.sendMail({
        from: `"${config.fromName}" <${config.fromEmail}>`,
        to,
        subject,
        html,
      });
      return { success: true };
    } catch (error) {
      console.error("SMTP error:", error);
      return { success: false, error: "SMTP send failed" };
    }
  }
}

export const emailClient = new EmailClient();
