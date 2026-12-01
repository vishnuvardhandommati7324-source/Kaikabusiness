"use client";

import React, { useState } from "react";
import { KaikaDashboard, type MarketplaceData } from "@/components/KaikaDashboard";
import {
  CreditSplashOverlay,
  type UnseenCreditsPayload,
} from "@/components/creator/CreditSplashOverlay";

interface CreatorDashboardWrapperProps {
  initialData: MarketplaceData;
  signedInUserId: string;
  signedInUserName: string;
  signedInUserAvatarUrl: string | null;
  isFirstVisit: boolean;
  unseenCredits: UnseenCreditsPayload;
}

export function CreatorDashboardWrapper({
  initialData,
  signedInUserId,
  signedInUserName,
  signedInUserAvatarUrl,
  isFirstVisit,
  unseenCredits,
}: CreatorDashboardWrapperProps) {
  const [showSplash, setShowSplash] = useState(unseenCredits.totalAmount > 0);

  return (
    <>
      {showSplash && (
        <CreditSplashOverlay
          credits={unseenCredits}
          onComplete={() => setShowSplash(false)}
        />
      )}
      <KaikaDashboard
        initialData={initialData}
        initialMode="CREATOR"
        lockMode={true}
        signedInUserId={signedInUserId}
        signedInUserName={signedInUserName}
        signedInUserAvatarUrl={signedInUserAvatarUrl}
        isFirstVisit={isFirstVisit}
      />
    </>
  );
}
