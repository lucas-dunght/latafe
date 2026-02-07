/**
 * Notification Sender — Orchestrator
 * Decides channel (Zalo, Email, both) based on employee preference
 * Creates Notification records in DB
 */

import { prisma } from "./prisma";
import { zaloClient } from "./zalo-client";
import { emailClient } from "./email-client";
import { renderTemplate, type TemplateType } from "./notification-templates";

interface SendResult {
  success: boolean;
  zaloResult?: { success: boolean; error?: string };
  emailResult?: { success: boolean; error?: string };
  notificationId?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type NotificationData = Record<string, any>;

async function getEmployeePreference(
  employeeId: string
): Promise<{ zalo: boolean; email: boolean }> {
  const config = await prisma.systemConfig.findUnique({
    where: { key: `notification_pref_${employeeId}` },
  });
  if (config) {
    try {
      const pref = JSON.parse(config.value);
      return {
        zalo: pref.channels?.zalo !== false,
        email: pref.channels?.email !== false,
      };
    } catch {
      // ignore
    }
  }
  return { zalo: true, email: true };
}

export async function sendNotification(params: {
  employeeId: string;
  type: TemplateType;
  data: NotificationData;
  channel?: "ZALO" | "EMAIL" | "BOTH";
}): Promise<SendResult> {
  const { employeeId, type, data, channel } = params;

  // 1. Get employee info
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { name: true, email: true, zaloId: true },
  });
  if (!employee) return { success: false };

  // 2. Get preference
  const pref = await getEmployeePreference(employeeId);

  // 3. Render template
  const appUrl =
    (await prisma.systemConfig.findUnique({ where: { key: "app_url" } }))
      ?.value ||
    process.env.NEXTAUTH_URL ||
    "";
  const template = renderTemplate(type, { ...data, appUrl });

  // 4. Determine channels
  const sendZalo =
    (channel === "ZALO" || channel === "BOTH" || !channel) &&
    pref.zalo &&
    !!employee.zaloId;
  const sendEmail =
    (channel === "EMAIL" || channel === "BOTH" || !channel) &&
    pref.email &&
    !!employee.email;

  let zaloResult: { success: boolean; error?: string } | undefined;
  let emailResult: { success: boolean; error?: string } | undefined;

  // 5. Send Zalo
  if (sendZalo && employee.zaloId) {
    zaloResult = await zaloClient.sendMessage(employee.zaloId, template.short);
  }

  // 6. Send Email
  if (sendEmail && employee.email) {
    emailResult = await emailClient.sendEmail(
      employee.email,
      template.subject,
      template.html
    );
  }

  // 7. Determine overall status
  const anySent =
    (zaloResult?.success || false) || (emailResult?.success || false);
  const notifChannel = sendZalo && sendEmail ? "BOTH" : sendZalo ? "ZALO" : "EMAIL";
  const status = anySent
    ? "SENT"
    : sendZalo || sendEmail
      ? "FAILED"
      : "PENDING";

  // 8. Create Notification record
  const notification = await prisma.notification.create({
    data: {
      employeeId,
      channel: notifChannel,
      type,
      title: template.title,
      message: template.short,
      sentAt: anySent ? new Date() : null,
      status: status as "PENDING" | "SENT" | "FAILED",
    },
  });

  return {
    success: anySent || (!sendZalo && !sendEmail),
    zaloResult,
    emailResult,
    notificationId: notification.id,
  };
}

/**
 * Batch send to multiple employees
 * Rate limited: 100ms delay between sends
 */
export async function sendBulkNotification(params: {
  employeeIds: string[];
  type: TemplateType;
  data: NotificationData;
}): Promise<{
  total: number;
  sent: number;
  failed: number;
  results: SendResult[];
}> {
  const { employeeIds, type, data } = params;
  const results: SendResult[] = [];
  let sent = 0;
  let failed = 0;

  for (const employeeId of employeeIds) {
    const result = await sendNotification({ employeeId, type, data });
    results.push(result);
    if (result.success) sent++;
    else failed++;

    // Rate limit
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return { total: employeeIds.length, sent, failed, results };
}
