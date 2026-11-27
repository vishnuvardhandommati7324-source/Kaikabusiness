import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getRoleDestination, getSessionUser } from "@/lib/auth";
import { loadMarketplaceData } from "@/lib/marketplace";
import { KaikaDashboard } from "@/components/KaikaDashboard";

async function CreatorDashboardLoader() {
  await connection();
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "INFLUENCER") {
    redirect(getRoleDestination(session.role));
  }

  const initialData = await loadMarketplaceData();
  return (
    <KaikaDashboard
      initialData={initialData}
      initialMode="CREATOR"
      lockMode={true}
      signedInUserId={session.userId}
      signedInUserName={session.name}
    />
  );
}

export default function CreatorDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Creator Studio...
          </div>
        </div>
      }
    >
      <CreatorDashboardLoader />
    </Suspense>
  );
}
