import { describe, expect, test } from "vitest";
import {
  getAppOrigin,
  getCanonicalAppUrl,
  getSpotifyRedirectUri,
} from "@/lib/app-url";

describe("canonical app origin", () => {
  test("keeps local development on the loopback origin", () => {
    expect(getAppOrigin("development", "https://ignored.example.com")).toBe(
      "http://127.0.0.1:3000",
    );
    expect(getSpotifyRedirectUri("development")).toBe(
      "http://127.0.0.1:3000/callback",
    );
  });

  test("uses the configured canonical production origin and OAuth callback", () => {
    const configured = "https://sort.example.com";

    expect(getAppOrigin("production", configured)).toBe(configured);
    expect(getSpotifyRedirectUri("production", configured)).toBe(
      "https://sort.example.com/callback",
    );
    expect(getCanonicalAppUrl("https://sort.example.com/sort?from=home", "production", configured))
      .toBeNull();
  });

  test("redirects alternate production hostnames while preserving the request URL", () => {
    expect(
      getCanonicalAppUrl(
        "https://spotify-sorter-git-feature.vercel.app/callback?code=abc#result",
        "production",
        "https://sort.example.com",
      ),
    ).toBe("https://sort.example.com/callback?code=abc#result");
  });

  test("fails clearly when the production origin is missing", () => {
    expect(() => getAppOrigin("production", undefined)).toThrow(
      "NEXT_PUBLIC_APP_URL is required in production",
    );
  });

  test.each([
    ["not a URL", "absolute HTTPS origin"],
    ["http://sort.example.com", "must use HTTPS"],
    ["https://sort.example.com/app", "only the origin"],
  ])("rejects invalid production origin %s", (configured, message) => {
    expect(() => getAppOrigin("production", configured)).toThrow(message);
  });
});
