import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createAiHandler, type AiConfig } from "./server/aiProxy";
import { createCodeHandler } from "./server/codeBridge";

function aiBridge(config: AiConfig): Plugin {
  const handlers = [createAiHandler(config), createCodeHandler()];
  const handler = (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const run = (index: number): void => index < handlers.length ? void handlers[index](request, response, () => run(index + 1)) : next();
    run(0);
  };
  return {
    name: "finishit-ai-bridge",
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

export default defineConfig(({ mode }) => {
  // No VITE_ prefix: these values are never included in the browser bundle.
  const env = loadEnv(mode, process.cwd(), "FINISHIT_AI_");
  return {
    plugins: [react(), aiBridge({ baseUrl: env.FINISHIT_AI_BASE_URL, key: env.FINISHIT_AI_KEY, model: env.FINISHIT_AI_MODEL })],
    server: { host: "127.0.0.1" },
    preview: { host: "127.0.0.1" },
  };
});
