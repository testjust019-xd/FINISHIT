// Local-only bridge to an OpenAI-compatible API. The key stays in this Node process.
import type { IncomingMessage, ServerResponse } from "node:http";

export type AiConfig = { baseUrl?: string; key?: string; model?: string };

const MAX_BODY = 200_000;

function send(response: ServerResponse, status: number, data: unknown) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(data));
}

function isSameOrigin(request: IncomingMessage): boolean {
  const origin = request.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

async function readBody(request: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function isMessage(value: unknown): value is { role: string; content: string } {
  const message = value as { role?: unknown; content?: unknown } | null;
  return typeof message?.content === "string" && ["system", "user", "assistant"].includes(message.role as string);
}

export function createAiHandler(config: AiConfig, timeoutMs = 120_000) {
  const ready = Boolean(config.baseUrl && config.key);

  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const path = request.url?.split("?")[0];
    if (path === "/api/ai/status") return send(response, 200, { configured: ready, model: config.model || "auto" });
    if (path !== "/api/ai/chat") return next();
    if (request.method !== "POST") return send(response, 405, { error: "Use POST." });
    // JSON only and same origin: another website must not be able to spend the key.
    if (!isSameOrigin(request) || !request.headers["content-type"]?.startsWith("application/json")) return send(response, 403, { error: "Request refused." });
    if (!ready) return send(response, 503, { error: "AI is not configured. Fill in the .env file and restart FINISHIT." });

    try {
      const body = await readBody(request);
      if (body === null) return send(response, 413, { error: "The discussion is too long to send." });
      let messages: unknown;
      try { messages = (JSON.parse(body) as { messages?: unknown }).messages; } catch { messages = null; }
      if (!Array.isArray(messages) || !messages.length || !messages.every(isMessage)) return send(response, 400, { error: "Invalid request." });

      const upstream = await fetch(`${config.baseUrl!.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.key}` },
        body: JSON.stringify({ model: config.model || "auto", messages: messages.map(({ role, content }) => ({ role, content })), stream: false }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!upstream.ok) return send(response, 502, { error: `The AI service answered with error ${upstream.status}. Check your key and its dashboard.` });
      const data = await upstream.json() as { choices?: { message?: { content?: unknown } }[] };
      const reply = data.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) return send(response, 502, { error: "The AI service returned an empty answer." });
      return send(response, 200, { reply });
    } catch {
      return send(response, 502, { error: "Cannot reach the AI service. Is FreeLLMAPI running?" });
    }
  };
}
