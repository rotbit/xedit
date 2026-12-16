import { describe, expect, it } from "vitest";
import { exportPaths, exportZipName, sanitizeSegment } from "@/lib/exportPaths";

describe("sanitizeSegment", () => {
  it("replaces characters Windows forbids", () => {
    expect(sanitizeSegment('a/b\\c:d*e?f"g<h>i|j', "x")).toBe("a_b_c_d_e_f_g_h_i_j");
  });
  it("drops trailing dots and spaces and refuses dot-only names", () => {
    expect(sanitizeSegment("notes. . ", "x")).toBe("notes");
    expect(sanitizeSegment("..", "x")).toBe("x");
    expect(sanitizeSegment("   ", "x")).toBe("x");
  });
  it("escapes reserved device names", () => {
    expect(sanitizeSegment("CON", "x")).toBe("CON_");
    expect(sanitizeSegment("lpt1.txt", "x")).toBe("lpt1.txt_");
    expect(sanitizeSegment("console", "x")).toBe("console");
  });
  it("caps very long names by character, not byte", () => {
    expect(Array.from(sanitizeSegment("长".repeat(300), "x")).length).toBe(80);
  });
});

describe("exportPaths", () => {
  it("lays docs out by folder, uncategorized under 未分类", () => {
    const paths = exportPaths([
      { id: "1", title: "周报", category: "工作/周报" },
      { id: "2", title: "随笔", category: "" },
      { id: "3", title: "想法", category: null },
      { id: "4", title: "", category: "未分类" },
    ]);
    expect([...paths.values()]).toEqual([
      "工作/周报/周报.md",
      "未分类/随笔.md",
      "未分类/想法.md",
      "未分类/未命名文章.md",
    ]);
  });
  it("disambiguates duplicates, ignoring case", () => {
    const paths = exportPaths([
      { id: "1", title: "Note", category: "A" },
      { id: "2", title: "note", category: "a" },
      { id: "3", title: "Note", category: "A" },
      { id: "4", title: "Note (2)", category: "A" },
    ]);
    expect([...paths.values()]).toEqual(["A/Note.md", "a/note (2).md", "A/Note (3).md", "A/Note (2) (2).md"]);
  });
});

describe("exportZipName", () => {
  it("uses the local date", () => {
    expect(exportZipName(new Date(2026, 0, 5, 23, 59))).toBe("xedit-export-2026-01-05.zip");
  });
});
