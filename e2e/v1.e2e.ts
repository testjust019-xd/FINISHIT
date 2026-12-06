import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

async function createProject(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Create your first project" }).click();
  await page.getByLabel("Project name").fill(name);
  await page.getByRole("button", { name: "Create project", exact: true }).click();
  await page.locator(".project-open").click();
}

async function openPage(page: Page, name: string) {
  await page.locator(".nav-item", { hasText: name }).click();
}

test.beforeEach(({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
});

test("takes a project from plan to published V1 and keeps it after reload", async ({ page }) => {
  await createProject(page, "Ghost");
  const status = page.locator(".v1-status");
  await page.getByLabel("V1 plan").fill("Login works");
  await page.getByLabel("New task").fill("Login");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByRole("button", { name: "Lock V1", exact: true }).click();
  await expect(status).toContainText("V1 locked");
  await expect(page.getByLabel("New task")).toHaveCount(0);

  await page.getByLabel("Report title").fill("Dark theme");
  await page.getByRole("button", { name: "Record" }).click();
  await page.getByLabel("Report type").selectOption("blocker");
  await page.getByLabel("Report title").fill("Crash");
  await page.getByRole("button", { name: "Record" }).click();
  await page.getByRole("button", { name: "Mark task complete" }).click();
  await expect(status).toContainText("blocking bug");

  await page.locator(".managed-task", { hasText: "Crash" }).getByRole("button", { name: "Mark report done" }).click();
  await expect(status).toContainText("V1 ready to publish");
  await page.getByRole("button", { name: "Mark V1 as published" }).click();

  await page.reload();
  await openPage(page, "Projects");
  await page.locator(".project-open").click();
  await expect(status).toContainText("V1 published");
  await expect(page.getByText("V2 list (1)")).toBeVisible();
});

test("exports a backup and restores it", async ({ page }) => {
  await createProject(page, "Keep me");
  await page.getByRole("button", { name: "Close", exact: true }).last().click();
  await openPage(page, "Settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const file = await (await download).path();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await openPage(page, "Settings");
  await page.locator("input[type=file]").setInputFiles(file);
  await expect(page.getByRole("status")).toHaveText("Backup restored.");
  await openPage(page, "Projects");
  await expect(page.getByRole("heading", { name: "Keep me" })).toBeVisible();
});

test("core screens request nothing outside the local server", async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on("request", (request) => {
    const target = new URL(request.url());
    if (target.protocol.startsWith("http") && target.host !== new URL(baseURL!).host) external.push(request.url());
  });
  await page.goto("/");
  for (const name of ["Projects", "Build Control", "Calendar", "Settings"]) {
    await openPage(page, name);
    await expect(page.locator(".content h1")).toBeVisible();
  }
  expect(external).toEqual([]);
});

test("discusses with the AI, applies only accepted changes and shows the plan", async ({ page }) => {
  await createProject(page, "Ghost");
  await page.getByLabel("Message to the AI").fill("I want a bot");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator(".ai-chat")).toContainText("Who is it for?");
  await page.getByRole("button", { name: "Generate plan" }).click();
  await expect(page.locator(".ai-proposal")).toContainText("Build login");
  await expect(page.locator(".managed-task-detailed")).toHaveCount(0);
  await page.getByLabel("Record idea: Dark theme").uncheck();
  await page.getByRole("button", { name: "Apply selected" }).click();
  await expect(page.locator(".managed-task-detailed")).toHaveCount(2);
  await expect(page.getByLabel("V1 plan")).toHaveValue("Login works");
  await expect(page.getByText("V2 list")).toHaveCount(0);

  await page.getByLabel("Message to the AI").fill("Add a beta milestone");
  await page.getByRole("button", { name: "Propose changes" }).click();
  await page.getByRole("button", { name: "Apply selected" }).click();

  await page.getByRole("button", { name: "Open plan" }).click();
  const plan = page.getByRole("dialog");
  await expect(plan.locator(".plan-next")).toContainText("Build login");
  await expect(plan).toContainText("Blocked by Build login");
  await expect(plan).toContainText("Beta release");
  await page.getByRole("button", { name: "Close plan" }).click();
  await expect(plan).toHaveCount(0);

  await page.getByRole("button", { name: "Close", exact: true }).last().click();
  await openPage(page, "Calendar");
  await expect(page.locator(".calendar-panel").first()).toBeVisible();
});

test("edits code, lets the AI propose changes, applies them with a snapshot and undoes", async ({ page }) => {
  const dir = mkdtempSync(path.join(tmpdir(), "finishit-e2e-"));
  mkdirSync(path.join(dir, "src"));
  writeFileSync(path.join(dir, "src", "app.js"), "console.log(\"hi\");\n");
  writeFileSync(path.join(dir, ".env"), "SECRET=1\n");
  await createProject(page, "Ghost");
  await page.getByRole("button", { name: "Open code" }).click();
  const code = page.getByRole("dialog", { name: /Code of/ });
  await code.getByLabel("Project folder path").fill(dir);
  await code.getByRole("button", { name: "Open folder" }).click();
  await expect(code.getByRole("button", { name: "app.js" })).toBeVisible();
  await expect(code.getByRole("button", { name: ".env" })).toHaveCount(0);

  await code.getByRole("button", { name: "app.js" }).click();
  await expect(code.getByLabel("File editor")).toHaveValue("console.log(\"hi\");\n");
  await code.getByLabel("Code request").fill("Add a greeting");
  await code.getByRole("button", { name: "Propose code changes" }).click();
  await expect(code.locator(".diff").first()).toContainText("hello world");
  expect(readFileSync(path.join(dir, "src", "app.js"), "utf8")).toBe("console.log(\"hi\");\n");
  await expect(code.getByRole("button", { name: "Apply selected" })).toBeDisabled();

  await code.getByRole("button", { name: "Initialize Git" }).click();
  await code.getByLabel("Apply docs.md").uncheck();
  await code.getByRole("button", { name: "Apply selected" }).click();
  await expect(code.getByRole("status")).toContainText("Snapshot");
  expect(readFileSync(path.join(dir, "src", "app.js"), "utf8")).toContain("hello world");
  expect(existsSync(path.join(dir, "docs.md"))).toBe(false);
  expect(execFileSync("git", ["-C", dir, "log", "--format=%s"], { encoding: "utf8" })).toContain("FINISHIT: snapshot before AI change");

  await code.getByRole("button", { name: "Undo this change" }).click();
  await expect(code.getByRole("status")).toHaveText("Restored.");
  expect(readFileSync(path.join(dir, "src", "app.js"), "utf8")).toBe("console.log(\"hi\");\n");
});

test("runs the agent on a task, applies its change and marks the task done only on request", async ({ page }) => {
  const dir = mkdtempSync(path.join(tmpdir(), "finishit-agent-"));
  mkdirSync(path.join(dir, "src"));
  writeFileSync(path.join(dir, "src", "app.js"), "console.log(\"hi\");\n");
  await createProject(page, "Ghost");
  await page.getByLabel("New task").fill("Add a greeting");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByRole("button", { name: "Open code" }).click();
  const code = page.getByRole("dialog", { name: /Code of/ });
  await code.getByLabel("Project folder path").fill(dir);
  await code.getByRole("button", { name: "Open folder" }).click();
  await expect(code.getByRole("button", { name: "app.js" })).toBeVisible();
  await code.getByRole("button", { name: "Initialize Git" }).click();
  await code.getByLabel("Agent task").selectOption({ label: "Add a greeting" });
  await code.getByRole("button", { name: "Run agent" }).click();
  await expect(code.getByLabel("Agent log")).toContainText("read src/app.js");
  await expect(code.locator(".diff").first()).toContainText("agent hello");
  expect(readFileSync(path.join(dir, "src", "app.js"), "utf8")).toBe("console.log(\"hi\");\n");
  await code.getByRole("button", { name: "Apply selected" }).click();
  await expect(code.getByRole("status")).toContainText("Snapshot");
  expect(readFileSync(path.join(dir, "src", "app.js"), "utf8")).toContain("agent hello");
  const done = () => page.evaluate(() => JSON.parse(localStorage.getItem("finishit.projects.v1") || "[]")[0].tasks[0].done);
  expect(await done()).toBe(false);
  await code.getByRole("button", { name: "Mark task done" }).click();
  expect(await done()).toBe(true);
});
