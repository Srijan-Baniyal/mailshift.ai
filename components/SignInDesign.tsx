import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Access your account",
};

export default function SignInDesign() {
  return (
    <main className="min-h-screen bg-background">
      <div className="grid min-h-screen md:grid-cols-2">
        <section
          aria-label="Brand imagery"
          className="relative hidden md:block"
        >
          <img
            src="/bright-modern-workspace-with-laptop-and-natural-li.png"
            alt="Bright, modern workspace with a laptop and natural light"
            className="h-full w-full object-cover"
          />
        </section>

        {/* Right: Sign-in panel */}
        <section className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <Card>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl text-balance">
                  Welcome back
                </CardTitle>
                <CardDescription className="text-pretty">
                  Sign in to access your account
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SignIn routing="hash" forceRedirectUrl={"/dashboard"} />
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
