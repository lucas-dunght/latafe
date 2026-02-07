/**
 * Notification templates — Zalo (short) + Email (HTML)
 * 11 template types with data interpolation
 */

export type TemplateType =
  | "REGISTRATION_OPEN"
  | "REGISTRATION_REMIND"
  | "REGISTRATION_LOCKED"
  | "SCHEDULE_APPROVED"
  | "LATE_REMINDER"
  | "LATE_WARNING"
  | "LATE_PENALTY"
  | "MONTHLY_SUMMARY"
  | "PAYROLL_CONFIRMED"
  | "EXEMPLARY_AWARD"
  | "FUND_TOP_CONTRIBUTOR";

interface TemplateResult {
  title: string;
  short: string; // Zalo plain text
  subject: string; // Email subject
  html: string; // Email HTML
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TemplateData = Record<string, any>;

function emailWrap(
  headerColor: string,
  icon: string,
  title: string,
  body: string,
  ctaText?: string,
  ctaUrl?: string
): string {
  const cta = ctaText && ctaUrl
    ? `<div style="text-align:center;margin:24px 0"><a href="${ctaUrl}" style="display:inline-block;padding:12px 28px;background:${headerColor};color:#fff;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">${ctaText}</a></div>`
    : "";
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:'Inter',sans-serif;background:#f8fafc"><div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;margin-top:20px;margin-bottom:20px;box-shadow:0 1px 3px rgba(0,0,0,0.1)"><div style="background:${headerColor};padding:20px 24px;color:#fff"><span style="font-size:20px;margin-right:8px">${icon}</span><span style="font-size:16px;font-weight:700">${title}</span></div><div style="padding:24px">${body}${cta}</div><div style="padding:16px 24px;border-top:1px solid #e2e8f0;text-align:center;color:#94a3b8;font-size:12px">— Latafe</div></div></body></html>`;
}

function infoBox(content: string): string {
  return `<div style="background:#f8fafc;border-radius:8px;padding:16px;margin:16px 0;font-size:14px;line-height:1.6">${content}</div>`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function renderTemplate(type: TemplateType, data: TemplateData): TemplateResult {
  const appUrl = data.appUrl || "";

  switch (type) {
    case "REGISTRATION_OPEN":
      return {
        title: "Mở đăng ký lịch",
        short: `📅 Đăng ký lịch tuần ${data.weekRange} đã mở!\n⏰ Hạn: ${data.deadline}\n👉 Vào app để đăng ký ngay.`,
        subject: `📅 Đăng ký lịch tuần ${data.weekRange} đã mở`,
        html: emailWrap("#2563EB", "📅", "Đăng ký lịch đã mở",
          `<p style="font-size:15px;color:#334155;line-height:1.6">Đăng ký lịch tuần <strong>${data.weekRange}</strong> đã mở.</p>` +
          infoBox(`⏰ <strong>Hạn đăng ký:</strong> ${data.deadline}`) +
          `<p style="color:#64748b;font-size:14px">Hãy đăng ký sớm để được xếp ca phù hợp.</p>`,
          "Đăng ký ngay", `${appUrl}/registration`
        ),
      };

    case "REGISTRATION_REMIND":
      return {
        title: "Nhắc đăng ký lịch",
        short: `⏰ Nhắc nhở: Bạn chưa đăng ký lịch tuần ${data.weekRange}!\nHạn cuối: ${data.deadline} (còn ${data.hoursLeft}h)\n👉 Đăng ký ngay kẻo trễ!`,
        subject: `⏰ Nhắc nhở đăng ký lịch tuần ${data.weekRange}`,
        html: emailWrap("#F59E0B", "⏰", "Nhắc nhở đăng ký",
          `<p style="font-size:15px;color:#334155;line-height:1.6">Bạn <strong>chưa đăng ký</strong> lịch tuần <strong>${data.weekRange}</strong>.</p>` +
          infoBox(`⏰ <strong>Hạn cuối:</strong> ${data.deadline}<br>⏳ <strong>Còn:</strong> ${data.hoursLeft} giờ`) +
          `<p style="color:#ef4444;font-size:14px;font-weight:600">Đăng ký ngay kẻo trễ!</p>`,
          "Đăng ký ngay", `${appUrl}/registration`
        ),
      };

    case "REGISTRATION_LOCKED":
      return {
        title: "Đã khóa đăng ký",
        short: `🔒 Đăng ký lịch tuần ${data.weekRange} đã đóng.\nLịch sẽ được Boss xếp và thông báo sau.`,
        subject: `🔒 Đăng ký lịch tuần ${data.weekRange} đã đóng`,
        html: emailWrap("#2563EB", "🔒", "Đăng ký đã đóng",
          `<p style="font-size:15px;color:#334155;line-height:1.6">Đăng ký lịch tuần <strong>${data.weekRange}</strong> đã đóng.</p>` +
          `<p style="color:#64748b;font-size:14px">Lịch sẽ được xếp và thông báo sau.</p>`,
        ),
      };

    case "SCHEDULE_APPROVED":
      return {
        title: "Lịch đã được duyệt",
        short: `🗓️ Lịch tuần ${data.weekRange} đã được duyệt!\n${data.assignments}\nNghỉ: ${data.daysOff}`,
        subject: `🗓️ Lịch tuần ${data.weekRange} đã duyệt`,
        html: emailWrap("#22C55E", "🗓️", "Lịch làm đã duyệt",
          `<p style="font-size:15px;color:#334155;line-height:1.6">Lịch tuần <strong>${data.weekRange}</strong> đã được duyệt.</p>` +
          infoBox(data.assignmentsHtml || data.assignments) +
          `<p style="color:#64748b;font-size:14px">Nghỉ: ${data.daysOff}</p>`,
          "Xem lịch", `${appUrl}/schedule`
        ),
      };

    case "LATE_REMINDER":
      return {
        title: "Đi muộn — Nhắc nhở",
        short: `💬 Bạn đi muộn ${data.lateMinutes} phút (${data.date} ca ${data.shift}).\nĐây là lần 1 trong tháng — được miễn phạt.\nLần sau sẽ bị phạt 50,000đ. Đi đúng giờ nhé! 💪`,
        subject: `💬 Nhắc nhở: Đi muộn ${data.lateMinutes} phút`,
        html: emailWrap("#F59E0B", "💬", "Đi muộn — Nhắc nhở",
          `<p style="font-size:15px;color:#334155;line-height:1.6">Bạn đi muộn <strong>${data.lateMinutes} phút</strong>.</p>` +
          infoBox(`📅 <strong>Ngày:</strong> ${data.date}<br>🕐 <strong>Ca:</strong> ${data.shift}<br>📊 <strong>Lần:</strong> 1 trong tháng — <span style="color:#22c55e">Miễn phạt</span>`) +
          `<p style="color:#64748b;font-size:14px">Lần 2 sẽ phạt 50,000đ. Cố gắng đi đúng giờ nhé! 💪</p>`,
        ),
      };

    case "LATE_WARNING":
      return {
        title: "Đi muộn — Cảnh báo",
        short: `⚠️ Bạn đi muộn ${data.lateMinutes} phút (${data.date} ca ${data.shift}).\nĐây là lần 2 trong tháng — phạt 50,000đ.\nLần 3 trở đi sẽ phạt 100,000đ/lần. Cố gắng đi đúng giờ! 🙏`,
        subject: `⚠️ Cảnh báo: Đi muộn lần 2 — Phạt 50,000đ`,
        html: emailWrap("#EF4444", "⚠️", "Đi muộn — Cảnh báo",
          `<p style="font-size:15px;color:#334155;line-height:1.6">Bạn đi muộn <strong>${data.lateMinutes} phút</strong>.</p>` +
          infoBox(`📅 <strong>Ngày:</strong> ${data.date}<br>🕐 <strong>Ca:</strong> ${data.shift}<br>📊 <strong>Lần:</strong> 2 trong tháng<br>💰 <strong>Phạt:</strong> <span style="color:#ef4444;font-weight:700">50,000đ</span>`) +
          `<p style="color:#ef4444;font-size:14px;font-weight:600">Lần 3 trở đi phạt 100,000đ/lần!</p>`,
        ),
      };

    case "LATE_PENALTY":
      return {
        title: `Đi muộn — Phạt lần ${data.lateCount}`,
        short: `🚫 Bạn đi muộn ${data.lateMinutes} phút (${data.date} ca ${data.shift}).\nLần ${data.lateCount} — phạt ${data.penaltyFormatted}.\nTổng phạt tháng: ${data.totalPenaltyFormatted}.`,
        subject: `🚫 Phạt đi muộn lần ${data.lateCount}: ${data.penaltyFormatted}`,
        html: emailWrap("#EF4444", "🚫", `Phạt đi muộn lần ${data.lateCount}`,
          `<p style="font-size:15px;color:#334155;line-height:1.6">Bạn đi muộn <strong>${data.lateMinutes} phút</strong>.</p>` +
          infoBox(`📅 <strong>Ngày:</strong> ${data.date}<br>🕐 <strong>Ca:</strong> ${data.shift}<br>📊 <strong>Lần:</strong> ${data.lateCount} trong tháng<br>💰 <strong>Phạt:</strong> <span style="color:#ef4444;font-weight:700">${data.penaltyFormatted}</span><br>💰 <strong>Tổng phạt tháng:</strong> ${data.totalPenaltyFormatted}`),
        ),
      };

    case "MONTHLY_SUMMARY":
      return {
        title: `Tổng kết tháng ${data.monthLabel}`,
        short: `📊 Tổng kết tháng ${data.monthLabel}:\n• Buổi làm: ${data.totalShifts}\n• Tổng giờ: ${data.totalHours}h\n• Đi muộn: ${data.lateCount} lần\n• Gương mẫu: ${data.exemplaryPoints} ⭐\n• Thực lĩnh: ${data.netPayFormatted}\nChi tiết xem tại app.`,
        subject: `📊 Tổng kết tháng ${data.monthLabel}`,
        html: emailWrap("#2563EB", "📊", `Tổng kết tháng ${data.monthLabel}`,
          infoBox(`👤 <strong>Buổi làm:</strong> ${data.totalShifts}<br>🕐 <strong>Tổng giờ:</strong> ${data.totalHours}h<br>⏰ <strong>Đi muộn:</strong> ${data.lateCount} lần<br>⭐ <strong>Gương mẫu:</strong> ${data.exemplaryPoints} điểm<br>💰 <strong>Thực lĩnh:</strong> <span style="color:#22c55e;font-weight:700">${data.netPayFormatted}</span>`),
          "Xem chi tiết", `${appUrl}/payroll`
        ),
      };

    case "PAYROLL_CONFIRMED":
      return {
        title: `Lương tháng ${data.monthLabel}`,
        short: `💰 Lương tháng ${data.monthLabel}:\n• Thu nhập: ${data.grossPayFormatted}\n• Khấu trừ: ${data.deductionsFormatted}\n• Thực lĩnh: ${data.netPayFormatted}\nChi tiết xem tại app.`,
        subject: `💰 Lương tháng ${data.monthLabel} đã xác nhận`,
        html: emailWrap("#22C55E", "💰", `Lương tháng ${data.monthLabel}`,
          `<p style="font-size:15px;color:#334155;line-height:1.6">Lương tháng <strong>${data.monthLabel}</strong> đã được xác nhận.</p>` +
          infoBox(`💵 <strong>Thu nhập:</strong> ${data.grossPayFormatted}<br>➖ <strong>Khấu trừ:</strong> ${data.deductionsFormatted}<br>✅ <strong>Thực lĩnh:</strong> <span style="color:#22c55e;font-weight:700;font-size:16px">${data.netPayFormatted}</span>`),
          "Xem chi tiết", `${appUrl}/payroll`
        ),
      };

    case "EXEMPLARY_AWARD":
      return {
        title: "Giải NV gương mẫu",
        short: `🏆 Chúc mừng ${data.employeeName}!\nBạn đạt ${data.rankTitle} nhân viên gương mẫu tháng ${data.monthLabel} với ${data.points} điểm! 🎉\nThưởng: ${data.reward}`,
        subject: `🏆 Chúc mừng! ${data.rankTitle} NV gương mẫu tháng ${data.monthLabel}`,
        html: emailWrap("#22C55E", "🏆", "Nhân viên gương mẫu",
          `<p style="font-size:18px;color:#334155;font-weight:700;text-align:center">Chúc mừng ${data.employeeName}!</p>` +
          `<p style="font-size:15px;color:#334155;text-align:center;line-height:1.6">Bạn đạt <strong>${data.rankTitle}</strong> nhân viên gương mẫu tháng <strong>${data.monthLabel}</strong> với <strong>${data.points} điểm</strong>! 🎉</p>` +
          infoBox(`🎁 <strong>Phần thưởng:</strong> ${data.reward}`),
        ),
      };

    case "FUND_TOP_CONTRIBUTOR":
      return {
        title: "Vinh danh quỹ phạt",
        short: `🎉 "Vinh danh" tháng ${data.monthLabel}!\nBạn đã đóng góp ${data.amountFormatted} cho quỹ phạt.\nCảm ơn bạn và mong tháng sau không như vậy! 🫶`,
        subject: `🎉 "Vinh danh" quỹ phạt tháng ${data.monthLabel}`,
        html: emailWrap("#F59E0B", "🎉", "Vinh danh quỹ phạt",
          `<p style="font-size:15px;color:#334155;line-height:1.6;text-align:center">"Vinh danh" tháng <strong>${data.monthLabel}</strong>!</p>` +
          infoBox(`💰 Bạn đã đóng góp <strong>${data.amountFormatted}</strong> cho quỹ phạt.`) +
          `<p style="color:#64748b;font-size:14px;text-align:center">Cảm ơn bạn và mong tháng sau không như vậy! 🫶</p>`,
        ),
      };

    default:
      return {
        title: "Thông báo",
        short: data.message || "Bạn có thông báo mới.",
        subject: "Thông báo từ Latafe",
        html: emailWrap("#2563EB", "📢", "Thông báo", `<p>${data.message || "Bạn có thông báo mới."}</p>`),
      };
  }
}
