// Stand-in for the AI service during UI tests.
import { createServer } from "node:http";

const plan = [
  { type: "set_plan", text: "Login works" },
  { type: "set_criteria", items: ["A user can sign in"] },
  { type: "add_task", ref: "N1", title: "Build login", priority: "high", dueDate: "2099-01-10" },
  { type: "add_task", ref: "N2", title: "Build menu", after: "N1" },
  { type: "add_report", title: "Dark theme", kind: "idea" },
];
const code = "I added a greeting.\n\n=== FILE: src/app.js ===\nconsole.log(\"hello world\");\n=== END FILE ===\n\n=== FILE: docs.md ===\n# Docs\n=== END FILE ===";
const change = [{ type: "add_milestone", title: "Beta release", dueDate: "2099-01-20" }];

createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const last = body ? JSON.parse(body).messages.at(-1).content : "";
    if (last.startsWith("Task:")) { response.setHeader("Content-Type", "application/json"); response.end(JSON.stringify({ choices: [{ message: { content: "=== READ: src/app.js ===" } }] })); return; }
    if (last.startsWith("Requested files:")) { response.setHeader("Content-Type", "application/json"); response.end(JSON.stringify({ choices: [{ message: { content: "I added a greeting after reading the file.\n\n=== FILE: src/app.js ===\nconsole.log(\"agent hello\");\n=== END FILE ===" } }] })); return; }
    if (last.startsWith("Add a greeting")) { response.setHeader("Content-Type", "application/json"); response.end(JSON.stringify({ choices: [{ message: { content: code } }] })); return; }
    const operations = last.startsWith("Propose only") ? change : last.startsWith("Now propose") ? plan : null;
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ choices: [{ message: { content: operations ? JSON.stringify({ operations }) : "Who is it for?" } }] }));
  });
}).listen(3999, "127.0.0.1");
