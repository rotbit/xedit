import { describe, expect, it } from "vitest";
import { docFontScale, docLayoutVars, docMaxWidth } from "@/lib/editor/docLayout";

describe("docLayout", () => {
  it("defaults reproduce the original fixed look", () => {
    expect(docFontScale("m")).toBe(1);
    expect(docMaxWidth("standard")).toBe("760px");
    expect(docLayoutVars("m", "standard")).toEqual({
      "--doc-font-scale": "1",
      "--doc-max-width": "760px",
    });
  });
  it("maps every option", () => {
    expect(docFontScale("s")).toBeLessThan(1);
    expect(docFontScale("l")).toBeGreaterThan(1);
    expect(docMaxWidth("narrow")).toBe("640px");
    expect(docMaxWidth("wide")).toBe("960px");
    expect(docMaxWidth("full")).toBe("none");
  });
  it("falls back on bad persisted values", () => {
    expect(docFontScale("huge")).toBe(1);
    expect(docFontScale(undefined)).toBe(1);
    expect(docMaxWidth(42)).toBe("760px");
  });
});
