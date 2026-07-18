import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { type, description, diagnosticDump } = req.body;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      return res.status(500).json({
        error: "Telegram Bot token or Chat ID is not configured on the server",
      });
    }

    const messageText = `🔔 *CueSub Feedback Report*\n*Type:* ${type.toUpperCase()}\n*Description:* ${description}\n\n${
      diagnosticDump ? `*Diagnostics Dump:*\n\`\`\`json\n${diagnosticDump}\n\`\`\`` : ""
    }`;

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: messageText,
        parse_mode: "Markdown",
      }),
    });

    if (response.ok) {
      return res.status(200).json({ success: true });
    } else {
      const tgError = await response.text();
      return res.status(response.status).json({
        error: `Telegram API error: ${tgError}`,
      });
    }
  } catch (error) {
    console.error("Error in support proxy handler:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
