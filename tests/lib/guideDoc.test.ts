import { describe, expect, it } from "vitest";
import { guideDoc } from "@/lib/guideDoc";
import { DEFAULT_MARKDOWN, WELCOME_TITLE } from "@/lib/welcomeDoc";
import { parseDueTag } from "@/lib/todos/dates";
import { LOCALES } from "@/i18n/locale";

describe("guideDoc", () => {
  for (const locale of LOCALES) {
    for (const signedIn of [false, true]) {
      it(`${locale}${signedIn ? " (signed in)" : ""}: has a title and body distinct from the legacy welcome doc`, () => {
        const g = guideDoc(locale, signedIn);
        expect(g.title.trim()).not.toBe("");
        expect(g.content.trim()).not.toBe("");
        // DEFAULT_MARKDOWN is a migration sentinel compared by equality: the guide must never be mistaken for it
        expect(g.content).not.toBe(DEFAULT_MARKDOWN);
        expect(g.title).not.toBe(WELCOME_TITLE);
        expect(g.content).not.toContain("{saving}");
      });
    }

    it(`${locale}: sample to-dos carry date tags the todo parser recognizes`, () => {
      const today = "2026-12-16";
      const todos = guideDoc(locale)
        .content.split("\n")
        .filter((l) => l.startsWith("- [ ] "));
      expect(todos.length).toBeGreaterThan(0);
      for (const line of todos) expect(parseDueTag(line.slice(6), today).due).not.toBeNull();
    });
  }

  it("tells signed-in and local readers different things about saving", () => {
    expect(guideDoc("zh", true).content).not.toBe(guideDoc("zh", false).content);
    expect(guideDoc("en", true).content).not.toBe(guideDoc("en", false).content);
  });
});
