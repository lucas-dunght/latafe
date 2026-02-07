/**
 * Zalo OA API Client
 * Sends messages via Zalo Official Account
 * Graceful fallback if not configured
 */

import { prisma } from "./prisma";

interface ZaloSendResult {
  success: boolean;
  error?: string;
}

class ZaloClient {
  private baseUrl = "https://openapi.zalo.me";

  private async getConfig(): Promise<{
    oaId: string;
    secretKey: string;
    accessToken: string;
    refreshToken: string;
  } | null> {
    const keys = [
      "zalo_oa_id",
      "zalo_secret_key",
      "zalo_access_token",
      "zalo_refresh_token",
    ];
    const configs = await prisma.systemConfig.findMany({
      where: { key: { in: keys } },
    });
    const map = new Map(configs.map((c) => [c.key, c.value]));

    const oaId = map.get("zalo_oa_id") || process.env.ZALO_OA_ID || "";
    const secretKey =
      map.get("zalo_secret_key") || process.env.ZALO_SECRET_KEY || "";
    const refreshToken =
      map.get("zalo_refresh_token") || process.env.ZALO_REFRESH_TOKEN || "";
    const accessToken = map.get("zalo_access_token") || "";

    if (!oaId || !secretKey || !refreshToken) return null;

    return { oaId, secretKey, accessToken, refreshToken };
  }

  async refreshAccessToken(): Promise<string | null> {
    const config = await this.getConfig();
    if (!config) return null;

    try {
      const res = await fetch(`${this.baseUrl}/v4.0/oa/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          refresh_token: config.refreshToken,
          app_id: config.oaId,
          grant_type: "refresh_token",
          secret_key: config.secretKey,
        }),
      });

      const data = await res.json();
      if (data.access_token) {
        await prisma.systemConfig.upsert({
          where: { key: "zalo_access_token" },
          update: { value: data.access_token },
          create: { key: "zalo_access_token", value: data.access_token },
        });
        if (data.refresh_token) {
          await prisma.systemConfig.upsert({
            where: { key: "zalo_refresh_token" },
            update: { value: data.refresh_token },
            create: { key: "zalo_refresh_token", value: data.refresh_token },
          });
        }
        return data.access_token;
      }
      console.error("Zalo token refresh failed:", data);
      return null;
    } catch (error) {
      console.error("Zalo token refresh error:", error);
      return null;
    }
  }

  async sendMessage(userId: string, message: string): Promise<ZaloSendResult> {
    const config = await this.getConfig();
    if (!config) {
      console.log("Zalo OA not configured, skipping");
      return { success: false, error: "Not configured" };
    }

    let token = config.accessToken;
    if (!token) {
      token = (await this.refreshAccessToken()) || "";
      if (!token) return { success: false, error: "Cannot get access token" };
    }

    const sendRequest = async (accessToken: string) => {
      const res = await fetch(`${this.baseUrl}/v3.0/oa/message/cs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          access_token: accessToken,
        },
        body: JSON.stringify({
          recipient: { user_id: userId },
          message: { text: message },
        }),
      });
      return res.json();
    };

    try {
      let result = await sendRequest(token);

      // Token expired — refresh and retry
      if (result.error === -216 || result.error === -124) {
        const newToken = await this.refreshAccessToken();
        if (newToken) {
          result = await sendRequest(newToken);
        } else {
          return { success: false, error: "Token refresh failed" };
        }
      }

      if (result.error === 0) {
        return { success: true };
      }
      return { success: false, error: `Zalo error: ${result.error} ${result.message}` };
    } catch (error) {
      console.error("Zalo send error:", error);
      return { success: false, error: "Network error" };
    }
  }
}

export const zaloClient = new ZaloClient();
