import type { ManagedProject } from "./ProjectsPage";

/** Returns null when the stored value is not a readable project list. */
export function parseProjects(raw: string | null): ManagedProject[] | null {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const valid = Array.isArray(parsed) && parsed.every((item) => typeof item === "object" && item !== null && typeof item.name === "string");
    return valid ? (parsed as ManagedProject[]) : null;
  } catch {
    return null;
  }
}
