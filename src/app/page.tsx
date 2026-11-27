import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getRoleDestination, getSessionUser } from "@/lib/auth";
import { loadMarketplaceData } from "@/lib/marketplace";
import { KaikaDashboard } from "@/components/KaikaDashboard";

async function MarketplaceLoader() {
  await connection();
  const session = await getSessionUser();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "ADMIN") {
    redirect(getRoleDestination(session.role));
  }

  const initialData = await loadMarketplaceData();
  return (
    <KaikaDashboard
      initialData={initialData}
      initialMode="ADMIN"
      lockMode={true}
      signedInUserId={session.userId}
      signedInUserName={session.name}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0F1E36] flex items-center justify-center text-sm text-slate-300">
          Loading Kaika Business...
        </div>
      }
    >
      <MarketplaceLoader />
    </Suspense>
  );
}
