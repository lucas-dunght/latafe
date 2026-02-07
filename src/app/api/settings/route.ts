import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateAIKeyCache } from "@/lib/ai-client";

// Default settings structure
const DEFAULT_SETTINGS = {
  general: {
    shopName: "Quán Cà Phê",
    address: "",
    phone: "",
    appUrl: "",
    employeesPerShift: 2,
    minDaysOff: 1,
  },
  shifts: {
    morning: { start: "07:00", end: "12:00" },
    afternoon: { start: "12:00", end: "17:00" },
    evening: { start: "17:00", end: "22:00" },
    registration: {
      openDay: "FRI",
      deadlineDay: "SAT",
      deadlineTime: "18:00",
      remindTime: "12:00",
    },
  },
  penalties: {
    graceCount: 1,
    graceMinutes: 5,
    level2Amount: 50000,
    level3Amount: 100000,
  },
  exemplary: {
    earlyTime: "06:55",
    topRewardCount: 2,
    rewardDescription: "1 ly đồ uống miễn phí",
  },
  meal: {
    allowanceAmount: 25000,
    minHours: 8,
  },
  notifications: {
    zalo: { oaId: "", connected: false },
    email: { provider: "resend", fromEmail: "", fromName: "Latafe", connected: false },
  },
};

const SENSITIVE_KEYS = ["resend_api_key", "smtp_pass", "zalo_secret_key", "zalo_refresh_token", "zalo_access_token", "anthropic_api_key"];

// GET /api/settings
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const configs = await prisma.systemConfig.findMany({
    where: {
      key: {
        startsWith: "settings_",
      },
    },
  });

  // Build settings from stored configs
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const settings: any = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  for (const config of configs) {
    const path = config.key.replace("settings_", "").split(".");
    let obj = settings;
    for (let i = 0; i < path.length - 1; i++) {
      if (!obj[path[i]]) obj[path[i]] = {};
      obj = obj[path[i]];
    }
    try {
      obj[path[path.length - 1]] = JSON.parse(config.value);
    } catch {
      obj[path[path.length - 1]] = config.value;
    }
  }

  // Check notification connection status
  const zaloOaId = await prisma.systemConfig.findUnique({ where: { key: "zalo_oa_id" } });
  const resendKey = await prisma.systemConfig.findUnique({ where: { key: "resend_api_key" } });
  const smtpHost = await prisma.systemConfig.findUnique({ where: { key: "smtp_host" } });

  settings.notifications.zalo.oaId = zaloOaId?.value || process.env.ZALO_OA_ID || "";
  settings.notifications.zalo.connected = !!(zaloOaId?.value || process.env.ZALO_OA_ID);
  settings.notifications.email.connected = !!(resendKey?.value || process.env.RESEND_API_KEY || smtpHost?.value || process.env.SMTP_HOST);

  const emailProvider = await prisma.systemConfig.findUnique({ where: { key: "email_provider" } });
  const emailFrom = await prisma.systemConfig.findUnique({ where: { key: "email_from" } });
  const emailFromName = await prisma.systemConfig.findUnique({ where: { key: "email_from_name" } });
  settings.notifications.email.provider = emailProvider?.value || "resend";
  settings.notifications.email.fromEmail = emailFrom?.value || process.env.EMAIL_FROM || "";
  settings.notifications.email.fromName = emailFromName?.value || process.env.EMAIL_FROM_NAME || "Latafe";

  // AI configuration
  const anthropicKey = await prisma.systemConfig.findUnique({ where: { key: "anthropic_api_key" } });
  const aiKeyValue = anthropicKey?.value || process.env.ANTHROPIC_API_KEY || "";
  settings.ai = {
    hasKey: !!aiKeyValue,
    keyPreview: aiKeyValue ? `sk-ant-...${aiKeyValue.slice(-6)}` : "",
    source: anthropicKey?.value ? "db" : process.env.ANTHROPIC_API_KEY ? "env" : "none",
  };

  return NextResponse.json(settings);
}

// PUT /api/settings
export async function PUT(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  // Flatten and store each setting
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function flatten(obj: any, prefix: string = ""): { key: string; value: string }[] {
    const result: { key: string; value: string }[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${k}` : k;
      if (v !== null && typeof v === "object" && !Array.isArray(v)) {
        result.push(...flatten(v, fullKey));
      } else {
        result.push({ key: `settings_${fullKey}`, value: JSON.stringify(v) });
      }
    }
    return result;
  }

  // Handle AI API key
  if (body.aiConfig) {
    const { apiKey } = body.aiConfig;
    if (apiKey !== undefined && apiKey !== "••••••••") {
      if (apiKey === "") {
        // Delete key
        await prisma.systemConfig.deleteMany({ where: { key: "anthropic_api_key" } });
      } else {
        await prisma.systemConfig.upsert({
          where: { key: "anthropic_api_key" },
          update: { value: apiKey, updatedBy: session.user.email },
          create: { key: "anthropic_api_key", value: apiKey, updatedBy: session.user.email },
        });
      }
      invalidateAIKeyCache();
    }
    delete body.aiConfig;
  }

  // Handle notification config separately (stored without settings_ prefix)
  if (body.notificationConfig) {
    const nc = body.notificationConfig;
    const notifKeys: { key: string; value: string }[] = [];

    if (nc.zaloOaId !== undefined) notifKeys.push({ key: "zalo_oa_id", value: nc.zaloOaId });
    if (nc.zaloSecretKey !== undefined) notifKeys.push({ key: "zalo_secret_key", value: nc.zaloSecretKey });
    if (nc.zaloRefreshToken !== undefined) notifKeys.push({ key: "zalo_refresh_token", value: nc.zaloRefreshToken });
    if (nc.emailProvider !== undefined) notifKeys.push({ key: "email_provider", value: nc.emailProvider });
    if (nc.resendApiKey !== undefined) notifKeys.push({ key: "resend_api_key", value: nc.resendApiKey });
    if (nc.emailFrom !== undefined) notifKeys.push({ key: "email_from", value: nc.emailFrom });
    if (nc.emailFromName !== undefined) notifKeys.push({ key: "email_from_name", value: nc.emailFromName });
    if (nc.smtpHost !== undefined) notifKeys.push({ key: "smtp_host", value: nc.smtpHost });
    if (nc.smtpPort !== undefined) notifKeys.push({ key: "smtp_port", value: nc.smtpPort });
    if (nc.smtpUser !== undefined) notifKeys.push({ key: "smtp_user", value: nc.smtpUser });
    if (nc.smtpPass !== undefined) notifKeys.push({ key: "smtp_pass", value: nc.smtpPass });
    if (nc.smtpSecure !== undefined) notifKeys.push({ key: "smtp_secure", value: String(nc.smtpSecure) });

    for (const { key, value } of notifKeys) {
      if (SENSITIVE_KEYS.includes(key) && value === "••••••••") continue;
      await prisma.systemConfig.upsert({
        where: { key },
        update: { value, updatedBy: session.user.email },
        create: { key, value, updatedBy: session.user.email },
      });
    }

    delete body.notificationConfig;
  }

  // Store regular settings
  const items = flatten(body);
  for (const { key, value } of items) {
    await prisma.systemConfig.upsert({
      where: { key },
      update: { value, updatedBy: session.user.email },
      create: { key, value, updatedBy: session.user.email },
    });
  }

  return NextResponse.json({ success: true });
}
