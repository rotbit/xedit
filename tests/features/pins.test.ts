import { describe, expect, it } from "vitest";
import {
  parsePins,
  pinScope,
  prunePins,
  readPins,
  remapPin,
  togglePin,
  writePins,
} from "@/features/workspace/lib/pins";

describe("pinScope", () => {
  it("separates cloud, browser and each folder", () => {
    expect(pinScope({ localMode: false, vaultName: null })).toBe("cloud");
    expect(pinScope({ localMode: true, vaultName: null })).toBe("browser");
    expect(pinScope({ localMode: true, vaultName: "笔记" })).toBe("vault:笔记");
  });
});

describe("togglePin", () => {
  it("appends new pins in order and removes existing ones", () => {
    let s = togglePin({}, "cloud", "a");
    s = togglePin(s, "cloud", "b");
    expect(s.cloud).toEqual(["a", "b"]);
    s = togglePin(s, "cloud", "a");
    expect(s.cloud).toEqual(["b"]);
    s = togglePin(s, "cloud", "b");
    expect(s.cloud).toBeUndefined();
  });
  it("leaves other scopes alone", () => {
    const s = togglePin({ browser: ["local-1"] }, "cloud", "a");
    expect(s.browser).toEqual(["local-1"]);
  });
});

describe("prunePins", () => {
  it("drops pins whose doc is gone and keeps order", () => {
    const s = prunePins({ cloud: ["a", "b", "c"] }, "cloud", new Set(["c", "a"]));
    expect(s.cloud).toEqual(["a", "c"]);
  });
  it("returns the same object when nothing changes", () => {
    const s = { cloud: ["a"] };
    expect(prunePins(s, "cloud", new Set(["a"]))).toBe(s);
    expect(prunePins(s, "browser", new Set())).toBe(s);
  });
  it("never judges ids that belong to another kind of library", () => {
    // A browser-library list seen while the scope already says "cloud" must not wipe the cloud pins
    const s = { cloud: ["abc"], browser: ["local-1", "local-v:x.md"] };
    expect(prunePins(s, "cloud", new Set(["local-1"]))).toBe(s);
    expect(prunePins(s, "browser", new Set(["local-2"])).browser).toEqual(["local-v:x.md"]);
  });
  it("ignores an empty list (e.g. the mirror before the first sync)", () => {
    const s = { cloud: ["abc"] };
    expect(prunePins(s, "cloud", new Set())).toBe(s);
  });
});

describe("remapPin", () => {
  it("moves a pinned local doc to its cloud id", () => {
    const s = remapPin({ browser: ["local-1", "local-2"], cloud: ["x"] }, "local-1", "srv", "cloud");
    expect(s.browser).toEqual(["local-2"]);
    expect(s.cloud).toEqual(["x", "srv"]);
  });
  it("is a no-op for docs that weren't pinned", () => {
    const s = { browser: ["local-2"] };
    expect(remapPin(s, "local-1", "srv", "cloud")).toBe(s);
  });
});

describe("parsePins", () => {
  it("survives bad data", () => {
    expect(parsePins(null)).toEqual({});
    expect(parsePins("not json")).toEqual({});
    expect(parsePins("[1,2]")).toEqual({});
    expect(parsePins('{"cloud":["a","a",3,""],"x":"y"}')).toEqual({ cloud: ["a"] });
  });
});

describe("storage", () => {
  it("round-trips through localStorage", () => {
    writePins(togglePin(readPins(), "cloud", "doc-1"));
    expect(readPins().cloud).toContain("doc-1");
    writePins(togglePin(readPins(), "cloud", "doc-1"));
    expect(readPins().cloud).toBeUndefined();
  });
});
