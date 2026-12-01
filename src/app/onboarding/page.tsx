import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getRoleDestination, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OnboardingClient } from "@/components/OnboardingClient";

async function OnboardingGate() {
  await connection();
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { name: true, email: true, role: true, isProfileComplete: true },
  });

  if (!user) {
    redirect("/login");
  }

  if (user.isProfileComplete) {
    redirect(getRoleDestination(user.role));
  }

  return (
    <OnboardingClient
      userName={user.name}
      userEmail={user.email}
      currentRole={user.role}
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
