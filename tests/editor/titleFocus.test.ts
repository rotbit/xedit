import { describe, expect, it } from "vitest";
import { consumeTitleFocus, requestTitleFocus } from "@/lib/editor/titleFocus";

describe("titleFocus", () => {
  it("fires once for the requested doc", () => {
    requestTitleFocus("a");
    expect(consumeTitleFocus("a")).toBe(true);
    expect(consumeTitleFocus("a")).toBe(false);
  });
  it("a different doc opening first clears the request", () => {
    requestTitleFocus("a");
    expect(consumeTitleFocus("b")).toBe(false);
    expect(consumeTitleFocus("a")).toBe(false);
  });
});
