// @vitest-environment node
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAiHandler } from "../server/aiProxy";

const servers: Server[] = [];
async function listen(handler: RequestListener): Promise<string> {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

let app = "";
let seenKey = "";
const chat = (headers: Record<string, string> = {}) => fetch(app + "/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });

beforeAll(async () => {
  const upstream = await listen((request, response) => {
    seenKey = request.headers.authorization ?? "";
    response.end(JSON.stringify({ choices: [{ message: { content: "hello" } }] }));
  });
  const handler = createAiHandler({ baseUrl: upstream + "/v1", key: "secret" });
  app = await listen((request, response) => { void handler(request, response, () => { response.statusCode = 404; response.end(); }); });
});

afterAll(() => { servers.forEach((server) => server.close()); });

describe("AI bridge", () => {
  it("adds the key on the server side", async () => {
    expect(await (await chat()).json()).toEqual({ reply: "hello" });
    expect(seenKey).toBe("Bearer secret");
  });

  it("never reveals the key in its status", async () => {
    expect(await (await fetch(app + "/api/ai/status")).json()).toEqual({ configured: true, model: "auto" });
  });

  it("refuses other origins and non JSON requests", async () => {
    expect((await chat({ Origin: "https://example.com" })).status).toBe(403);
    expect((await chat({ "Content-Type": "text/plain" })).status).toBe(403);
  });
});
