import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { SortScreen } from "@/components/SortScreen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/components/SortLayout", () => ({
  SortLayout: () => createElement("div", null, "sort layout"),
}));

vi.mock("@/hooks/useSortState", () => ({
  useSortState: () => ({
    loading: false,
    authError: null,
    sourceType: "liked",
    sourceTrackCount: 3,
    sessionSorted: 1,
    feedback: { message: "This should not appear", type: "info" },
    displayName: "Test user",
    handleLogout: vi.fn(),
  }),
}));

describe("SortScreen feedback", () => {
  test("does not render bottom feedback messages", () => {
    // Keep the feedback populated to prove the screen no longer exposes a toast surface.
    const html = renderToStaticMarkup(createElement(SortScreen));

    expect(html).not.toContain("This should not appear");
  });
});
