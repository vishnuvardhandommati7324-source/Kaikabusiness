import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadMarketplaceData } from "@/lib/marketplace";
import { prisma } from "@/lib/prisma";
import { KaikaDashboard } from "@/components/KaikaDashboard";

async function AdminDashboardLoader() {
  await connection();
  const session = await getSessionUser();
  if (!session) {
    redirect("/admin/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true, name: true, avatarUrl: true },
  });

  if (!user || user.role !== "ADMIN") {
    notFound();
  }

  const initialData = await loadMarketplaceData();
  return (
    <KaikaDashboard
      initialData={initialData}
      initialMode="ADMIN"
      lockMode={true}
      signedInUserId={session.userId}
      signedInUserName={user.name}
      signedInUserAvatarUrl={user.avatarUrl}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Admin Desk...
          </div>
        </div>
      }
    >
      <AdminDashboardLoader />
    </Suspense>
  );
}
