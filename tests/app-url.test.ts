import { describe, expect, test } from "vitest";
import { getSpotifyRedirectUri } from "@/lib/app-url";

describe("spotify redirect URI", () => {
  test("uses the fixed loopback callback in development", () => {
    expect(getSpotifyRedirectUri("development")).toBe(
      "http://127.0.0.1:3000/callback",
    );
    expect(getSpotifyRedirectUri("development", "https://ignored.example.com")).toBe(
      "http://127.0.0.1:3000/callback",
    );
  });

  test("uses the configured production origin for the OAuth callback", () => {
    expect(getSpotifyRedirectUri("production", "https://sort.example.com")).toBe(
      "https://sort.example.com/callback",
    );
  });

  test("fails clearly when the production origin is missing", () => {
    expect(() => getSpotifyRedirectUri("production", undefined)).toThrow(
      "NEXT_PUBLIC_APP_URL is required in production",
    );
  });

  test.each([
    ["not a URL", "absolute HTTPS origin"],
    ["http://sort.example.com", "must be an HTTPS origin"],
    ["https://sort.example.com/app", "without a path"],
  ])("rejects invalid production origin %s", (configured, message) => {
    expect(() => getSpotifyRedirectUri("production", configured)).toThrow(message);
  });
});
