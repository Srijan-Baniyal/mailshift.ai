import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignUp } from "@clerk/nextjs";
import Image from "next/image";
import SIGN from "@/public/sign/SignUp.png";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Access your account",
};

export default function SignUpDesign() {
  return (
    <main className="min-h-screen bg-background">
      <div className="grid min-h-screen md:grid-cols-2">
        <section
          aria-label="Brand imagery"
          className="relative hidden md:block"
        >
          <Image
            width={1200}
            height={624}
            src={SIGN}
            alt="Bright, modern workspace with a laptop and natural light"
            className="h-full w-full object-cover"
            loading="eager"
          />
        </section>
        <section className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <Card>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl text-balance">
                  Create your account
                </CardTitle>
                <CardDescription className="text-pretty">
                  Create your account to access your account
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SignUp routing="hash" forceRedirectUrl={"/dashboard"} />
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
