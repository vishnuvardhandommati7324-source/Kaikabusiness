import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { OnboardingClient } from "@/components/OnboardingClient";

async function OnboardingGate() {
  await connection();
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }

  return (
    <OnboardingClient
      userName={session.name}
      userEmail={session.email}
      currentRole={session.role}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center text-sm text-slate-500">
          Loading onboarding...
        </div>
      }
    >
      <OnboardingGate />
    </Suspense>
  );
}
