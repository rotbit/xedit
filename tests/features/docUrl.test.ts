import { describe, expect, it } from "vitest";
import { docFromSearch, docHref, historyModeFor } from "@/features/workspace/lib/docUrl";

describe("docFromSearch", () => {
  it("reads the doc id", () => {
    expect(docFromSearch("?doc=abc")).toBe("abc");
    expect(docFromSearch("?x=1&doc=local-v%3Aa%2Fb.md")).toBe("local-v:a/b.md");
  });
  it("treats a missing or empty param as no doc", () => {
    expect(docFromSearch("")).toBeNull();
    expect(docFromSearch("?doc=")).toBeNull();
    expect(docFromSearch("?new=1")).toBeNull();
  });
});

describe("docHref", () => {
  it("round-trips ids that need escaping", () => {
    const id = "local-v:笔记/a b&c.md";
    const href = docHref(id);
    expect(href.startsWith("/?doc=")).toBe(true);
    expect(docFromSearch(href.slice(1))).toBe(id);
  });
  it("is the bare root without a doc", () => {
    expect(docHref(null)).toBe("/");
  });
});

describe("historyModeFor", () => {
  it("writes nothing when the URL already matches", () => {
    expect(historyModeFor("a", "a")).toBeNull();
    expect(historyModeFor(null, null)).toBeNull();
    expect(historyModeFor("a", "a", "replace")).toBeNull();
  });
  it("pushes when opening from a view or closing", () => {
    expect(historyModeFor(null, "a")).toBe("push");
    expect(historyModeFor("a", null)).toBe("push");
  });
  it("replaces when hopping doc to doc", () => {
    expect(historyModeFor("a", "b")).toBe("replace");
  });
  it("honours an explicit intent", () => {
    expect(historyModeFor("a", null, "replace")).toBe("replace");
    expect(historyModeFor(null, "a", "replace")).toBe("replace");
    expect(historyModeFor("a", "b", "push")).toBe("push");
  });
});
