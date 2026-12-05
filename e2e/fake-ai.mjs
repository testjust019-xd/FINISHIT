// Stand-in for the AI service during UI tests.
import { createServer } from "node:http";

createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const content = body.includes("JSON only") ? JSON.stringify({ notes: "A small bot", plan: "Login works", tasks: ["Build login"], later: ["Dark theme"] }) : "Who is it for?";
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ choices: [{ message: { content } }] }));
  });
}).listen(3999, "127.0.0.1");
