import { describe, expect, it } from "vitest";
import { classifyBuildIssue } from "./BuildControl";

describe("FINISHIT build issue policy", () => {
  it("pauses affected work for a blocking issue", () => {
    expect(classifyBuildIssue("blocking")).toBe("pause");
  });

  it("defers a non-blocking issue to the correction session", () => {
    expect(classifyBuildIssue("deferred")).toBe("defer");
  });
});
