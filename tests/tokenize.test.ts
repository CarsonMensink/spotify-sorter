import { describe, expect, test } from "vitest";
import { tokenizeName } from "@/lib/tokenize";

describe("tokenizeName", () => {
  test("lowercases names and splits on whitespace, hyphens, ampersands, and slashes", () => {
    expect(tokenizeName("Indie-Rock & Alt/Pop Mix")).toEqual([
      "indie",
      "rock",
      "alt",
      "pop",
      "mix",
    ]);
  });

  test("drops short filler words", () => {
    expect(tokenizeName("An Ode to Lo-Fi at 2 AM")).toEqual(["ode"]);
  });

  test("returns an empty array for names without useful tokens", () => {
    expect(tokenizeName("A & B / C")).toEqual([]);
  });
});
