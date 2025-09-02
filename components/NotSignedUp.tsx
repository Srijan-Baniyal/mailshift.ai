"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NotSignedUp() {
  return (
    <section
      aria-labelledby="not-signed-up-title"
      className="rounded-2xl border bg-card text-card-foreground p-6 md:p-8 shadow-sm"
    >
      <header className="mb-4 md:mb-6">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Access Required
        </p>
        <h1
          id="not-signed-up-title"
          className="text-balance mt-2 text-2xl md:text-3xl font-semibold"
        >
          You’re not signed up yet
        </h1>
      </header>

      <p className="text-pretty text-sm md:text-base text-muted-foreground mb-6 md:mb-8">
        To continue, please create an account. Already have one? Sign in with
        your existing credentials.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button asChild className="w-full sm:w-auto">
          <Link href="/signup" aria-label="Create your account">
            Create your account
          </Link>
        </Button>

        <Button
          asChild
          variant="outline"
          className="w-full sm:w-auto bg-transparent"
        >
          <Link href="/signin" aria-label="Sign in to your account">
            I already have an account
          </Link>
        </Button>
      </div>

      <footer className="mt-6 md:mt-8">
        <p className="text-xs text-muted-foreground">
          Need help? Visit our Help Center or contact support after signing in.
        </p>
      </footer>
    </section>
  );
}
