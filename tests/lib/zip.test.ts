import { describe, expect, it } from "vitest";
import { buildZip, crc32 } from "@/lib/zip";

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Walk the archive the way an unzipper does: EOCD → central directory → local headers */
function readZip(zip: Uint8Array) {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const eocd = zip.length - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const count = view.getUint16(eocd + 10, true);
  const cdSize = view.getUint32(eocd + 12, true);
  const cdStart = view.getUint32(eocd + 16, true);
  expect(cdStart + cdSize).toBe(eocd);
  const files: { name: string; flags: number; crc: number; data: Uint8Array }[] = [];
  let p = cdStart;
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(p, true)).toBe(0x02014b50);
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const crc = view.getUint32(p + 16, true);
    const size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const offset = view.getUint32(p + 42, true);
    const name = dec.decode(zip.subarray(p + 46, p + 46 + nameLen));
    expect(method).toBe(0);
    // The local header must agree with the central directory
    expect(view.getUint32(offset, true)).toBe(0x04034b50);
    expect(view.getUint16(offset + 6, true)).toBe(flags);
    expect(view.getUint32(offset + 14, true)).toBe(crc);
    const localNameLen = view.getUint16(offset + 26, true);
    expect(dec.decode(zip.subarray(offset + 30, offset + 30 + localNameLen))).toBe(name);
    const start = offset + 30 + localNameLen + view.getUint16(offset + 28, true);
    files.push({ name, flags, crc, data: zip.subarray(start, start + size) });
    p += 46 + nameLen;
  }
  return files;
}

describe("crc32", () => {
  it("matches known vectors", () => {
    expect(crc32(enc.encode(""))).toBe(0);
    expect(crc32(enc.encode("hello"))).toBe(0x3610a686);
    expect(crc32(enc.encode("The quick brown fox jumps over the lazy dog"))).toBe(0x414fa339);
  });
});

describe("buildZip", () => {
  it("writes a readable store-only archive with UTF-8 names", () => {
    const zip = buildZip(
      [
        { path: "未分类/你好.md", data: "# 标题\n\n正文" },
        { path: "工作/周报 (2).md", data: "" },
        { path: "a.md", data: enc.encode("abc") },
      ],
      new Date(2026, 11, 16, 9, 30, 10)
    );
    const files = readZip(zip);
    expect(files.map((f) => f.name)).toEqual(["未分类/你好.md", "工作/周报 (2).md", "a.md"]);
    for (const f of files) {
      expect(f.flags & 0x0800).toBe(0x0800);
      expect(crc32(f.data)).toBe(f.crc);
    }
    expect(dec.decode(files[0].data)).toBe("# 标题\n\n正文");
    expect(files[1].data.length).toBe(0);
  });
  it("an empty archive is just the end record", () => {
    const zip = buildZip([]);
    expect(zip.length).toBe(22);
    expect(readZip(zip)).toEqual([]);
  });
  it("stores the DOS timestamp", () => {
    const zip = buildZip([{ path: "x", data: "" }], new Date(2026, 11, 16, 9, 30, 10));
    const view = new DataView(zip.buffer);
    expect(view.getUint16(10, true)).toBe((9 << 11) | (30 << 5) | 5);
    expect(view.getUint16(12, true)).toBe(((2026 - 1980) << 9) | (12 << 5) | 16);
  });
});
