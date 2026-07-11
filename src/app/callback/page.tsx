"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { consumeOAuthSession } from "@/lib/spotify-auth";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const hasHandledCallback = useRef(false);

  useEffect(() => {
    if (hasHandledCallback.current) {
      return;
    }
    hasHandledCallback.current = true;

    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const spotifyError = searchParams.get("error");

    if (spotifyError) {
      setError("Spotify login was cancelled or denied.");
      return;
    }

    if (!code || !state) {
      setError("Missing authorization code from Spotify.");
      return;
    }

    const { codeVerifier, expectedState } = consumeOAuthSession();

    if (!codeVerifier || state !== expectedState) {
      setError("Login session expired. Please try again.");
      return;
    }

    fetch("/api/auth/callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        codeVerifier,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to complete login");
        }
        router.replace("/sort");
      })
      .catch((err: Error) => {
        setError(err.message);
      });
  }, [searchParams, router]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm text-red-400">{error}</p>
        <Link
          href="/"
          className="rounded-full bg-[var(--spotify-green)] px-6 py-2.5 text-sm font-bold text-black"
        >
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--spotify-green)] border-t-transparent" />
      <p className="text-sm text-[var(--text-secondary)]">Connecting your Spotify account...</p>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--spotify-green)] border-t-transparent" />
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
