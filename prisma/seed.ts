import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clean existing records in dependency order so seed is idempotent
  await prisma.dispute.deleteMany();
  await prisma.message.deleteMany();
  await prisma.ambassadorMilestone.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.influencerProfile.deleteMany();
  await prisma.user.deleteMany();

  // 1. Users: Brands, Creators, Admin
  const apexFitness = await prisma.user.create({
    data: {
      email: "partnerships@apexfitness.in",
      role: "BRAND",
      name: "Apex Fitness",
      city: "Gurugram",
      avatarUrl: "https://api.dicebear.com/9.x/initials/svg?seed=AF&backgroundColor=0F1E36",
      isVerified: true,
      isProfileComplete: true,
      privacyGuardEnabled: true,
      availableBalance: 185000,
    },
  });

  const aromaBlends = await prisma.user.create({
    data: {
      email: "growth@aromablends.in",
      role: "BRAND",
      name: "Aroma Blends Cafe",
      city: "Bengaluru",
      avatarUrl: "https://api.dicebear.com/9.x/initials/svg?seed=AB&backgroundColor=16A34A",
      isVerified: true,
      isProfileComplete: true,
      privacyGuardEnabled: true,
      availableBalance: 92000,
    },
  });

  const ananya = await prisma.user.create({
    data: {
      email: "ananya@kaika.in",
      role: "INFLUENCER",
      name: "Ananya Sharma",
      city: "Mumbai",
      avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=AnanyaSharma",
      isVerified: true,
      isProfileComplete: true,
      privacyGuardEnabled: true,
      availableBalance: 48500,
    },
  });

  const kabir = await prisma.user.create({
    data: {
      email: "kabir@kaika.in",
      role: "INFLUENCER",
      name: "Kabir Mehta",
      city: "Bengaluru",
      avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=KabirMehta",
      isVerified: true,
      isProfileComplete: true,
      privacyGuardEnabled: true,
      availableBalance: 112000,
    },
  });

  const meera = await prisma.user.create({
    data: {
      email: "meera@kaika.in",
      role: "INFLUENCER",
      name: "Meera Nair",
      city: "Kochi",
      avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=MeeraNair",
      isVerified: true,
      isProfileComplete: true,
      privacyGuardEnabled: true,
      availableBalance: 27000,
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      email: "admin@kaikabusiness.in",
      role: "ADMIN",
      name: "Manohar Thaneeru",
      city: "Mumbai",
      avatarUrl: "https://api.dicebear.com/9.x/initials/svg?seed=RD&backgroundColor=0F1E36",
      isVerified: true,
      isProfileComplete: true,
      privacyGuardEnabled: true,
      availableBalance: 0,
    },
  });

  // 2. Influencer Profiles
  await prisma.influencerProfile.createMany({
    data: [
      {
        userId: ananya.id,
        niche: "Fitness & Nutrition",
        languages: ["English", "Hindi"],
        followersCount: 245000,
        avgReach: 68000,
        rating: 4.9,
        completedDealsCount: 18,
        storyRate: 8500,
        reelRate: 22000,
        ambassadorMonthlyRate: 65000,
        referenceVideos: [
          {
            title: "Morning Mobility & Whey Routine",
            thumbnail: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400",
            url: "https://instagram.com/reel/ananya-mobility",
          },
          {
            title: "High-Protein Indian Tiffin Prep",
            thumbnail: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
            url: "https://instagram.com/reel/ananya-tiffin",
          },
        ],
        instagramHandle: "@ananyafit.in",
        youtubeHandle: "Ananya Sharma Fit",
        upiId: "ananya@okhdfcbank",
        bankAccountMasked: "HDFC •••• 4821",
        panTdsDetails: "PAN: ABCPS1234K • TDS 10% (Sec 194J)",
      },
      {
        userId: kabir.id,
        niche: "Tech & Lifestyle",
        languages: ["English", "Hindi", "Kannada"],
        followersCount: 410000,
        avgReach: 115000,
        rating: 4.85,
        completedDealsCount: 27,
        storyRate: 12000,
        reelRate: 35000,
        ambassadorMonthlyRate: 95000,
        referenceVideos: [
          {
            title: "Smartwatch & Recovery Tracker Review",
            thumbnail: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
            url: "https://youtube.com/shorts/kabir-smartwatch",
          },
          {
            title: "Bengaluru Home Studio Desk Tour",
            thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400",
            url: "https://instagram.com/reel/kabir-desk",
          },
        ],
        instagramHandle: "@kabirtech.in",
        youtubeHandle: "Kabir Mehta Unboxed",
        upiId: "kabir@ybl",
        bankAccountMasked: "ICICI •••• 9034",
        panTdsDetails: "PAN: DEFPK5678M • TDS 10% (Sec 194J)",
      },
      {
        userId: meera.id,
        niche: "Specialty Coffee & Food",
        languages: ["English", "Malayalam", "Tamil"],
        followersCount: 162000,
        avgReach: 49000,
        rating: 4.95,
        completedDealsCount: 14,
        storyRate: 6000,
        reelRate: 16500,
        ambassadorMonthlyRate: 48000,
        referenceVideos: [
          {
            title: "South Indian Filter vs Pour-Over",
            thumbnail: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400",
            url: "https://instagram.com/reel/meera-pourover",
          },
        ],
        instagramHandle: "@meerabrews",
        youtubeHandle: "Meera Nair Eats",
        upiId: "meera@okaxis",
        bankAccountMasked: "SBI •••• 1190",
        panTdsDetails: "PAN: GHIPN9012L • TDS 10% (Sec 194J)",
      },
    ],
  });

  // 3. Campaigns
  const campApexReel = await prisma.campaign.create({
    data: {
      brandId: apexFitness.id,
      title: "Apex Whey Isolate 30-Day Transformation Reel",
      niche: "Fitness & Nutrition",
      description:
        "Looking for authentic Indian fitness creators to showcase post-workout recovery with Apex Whey Isolate (Belgian Chocolate). Include macro breakdown and swipe-up story.",
      deliverableType: "REEL",
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      targetAudience: "Metro India • Ages 21-34 • Gym & Running",
      maxBudget: 35000,
      referenceMediaUrl: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600",
      status: "OPEN",
    },
  });

  const campApexAmbassador = await prisma.campaign.create({
    data: {
      brandId: apexFitness.id,
      title: "Apex Pro Q4 Brand Ambassador Retainer",
      niche: "Tech & Lifestyle",
      description:
        "3-month recurring ambassador partnership covering smart gym gear, recovery wearables, and monthly live Q&A sessions.",
      deliverableType: "BRAND_AMBASSADOR",
      deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      targetAudience: "Tier-1 Cities • Tech-savvy Fitness Enthusiasts",
      maxBudget: 95000,
      referenceMediaUrl: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600",
      status: "IN_PROGRESS",
    },
  });

  const campAromaStory = await prisma.campaign.create({
    data: {
      brandId: aromaBlends.id,
      title: "Monsoon Pour-Over & Cold Brew Launch Stories",
      niche: "Specialty Coffee & Food",
      description:
        "3-frame Instagram Story sequence featuring our Chikmagalur single-estate cold brew cans with a trackable discount sticker.",
      deliverableType: "STORY",
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      targetAudience: "Bengaluru & Mumbai • Remote Workers & Coffee Lovers",
      maxBudget: 15000,
      referenceMediaUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600",
      status: "OPEN",
    },
  });

  const campAromaReel = await prisma.campaign.create({
    data: {
      brandId: aromaBlends.id,
      title: "Bengaluru Indiranagar Flagship Tasting Reel",
      niche: "Specialty Coffee & Food",
      description:
        "60-second cinematic tasting reel shot at our Indiranagar roastery highlighting espresso flights and artisanal bakes.",
      deliverableType: "REEL",
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      targetAudience: "Bengaluru • Ages 22-38 • Cafe Hoppers",
      maxBudget: 25000,
      referenceMediaUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600",
      status: "IN_PROGRESS",
    },
  });

  // 4. Deals & Escrow
  const dealLiveTimer = await prisma.deal.create({
    data: {
      campaignId: campApexReel.id,
      brandId: apexFitness.id,
      influencerId: ananya.id,
      deliverableSummary: "1x 60s Transformation Reel + 2x Story Link Stickers",
      baseAmount: 22000,
      protectionFee: 1100,
      totalEscrowAmount: 23100,
      status: "LIVE_SUBMITTED",
      submittedPostUrl: "https://instagram.com/reel/kaika-apex-ananya-01",
      autoReleaseAt: new Date(Date.now() + 54 * 60 * 60 * 1000),
    },
  });

  const dealAmbassador = await prisma.deal.create({
    data: {
      campaignId: campApexAmbassador.id,
      brandId: apexFitness.id,
      influencerId: kabir.id,
      deliverableSummary: "3-Month Q4 Ambassador Retainer (2 Reels + 4 Stories/mo)",
      baseAmount: 95000,
      protectionFee: 4750,
      totalEscrowAmount: 99750,
      status: "FUNDED_HELD",
    },
  });

  const dealDisputed = await prisma.deal.create({
    data: {
      campaignId: campAromaReel.id,
      brandId: aromaBlends.id,
      influencerId: meera.id,
      deliverableSummary: "1x Indiranagar Flagship Tasting Reel + Raw B-Roll",
      baseAmount: 16500,
      protectionFee: 825,
      totalEscrowAmount: 17325,
      status: "DISPUTED",
      submittedPostUrl: "https://instagram.com/reel/meera-aroma-draft",
    },
  });

  const dealNegotiation = await prisma.deal.create({
    data: {
      campaignId: campAromaStory.id,
      brandId: aromaBlends.id,
      influencerId: ananya.id,
      deliverableSummary: "3x Morning Cold Brew Stories with Coupon Code",
      baseAmount: 8500,
      protectionFee: 425,
      totalEscrowAmount: 8925,
      status: "NEGOTIATION",
    },
  });

  await prisma.deal.create({
    data: {
      campaignId: campApexReel.id,
      brandId: apexFitness.id,
      influencerId: kabir.id,
      deliverableSummary: "1x Smart Shaker Bottle Unboxing Reel",
      baseAmount: 35000,
      protectionFee: 1750,
      totalEscrowAmount: 36750,
      status: "RELEASED",
      submittedPostUrl: "https://youtube.com/shorts/kabir-apex-shaker",
    },
  });

  // 5. Ambassador Milestones for Kabir's 3-month retainer
  await prisma.ambassadorMilestone.createMany({
    data: [
      {
        dealId: dealAmbassador.id,
        monthLabel: "Month 1 • October",
        amount: 31667,
        status: "PAID_RELEASED",
        checklistItems: [
          { label: "Kickoff unboxing Reel published", done: true },
          { label: "2x Story swipe-ups with UTM link", done: true },
          { label: "Monthly insights screenshot uploaded", done: true },
        ],
      },
      {
        dealId: dealAmbassador.id,
        monthLabel: "Month 2 • November",
        amount: 31667,
        status: "HELD_SAFE",
        checklistItems: [
          { label: "Recovery tracker comparison Reel", done: true },
          { label: "2x Story Q&A stickers", done: true },
          { label: "Brand tag & paid partnership label verified", done: false },
        ],
      },
      {
        dealId: dealAmbassador.id,
        monthLabel: "Month 3 • December",
        amount: 31666,
        status: "LOCKED_UPCOMING",
        checklistItems: [
          { label: "Year-end fitness challenge Reel", done: false },
          { label: "4x Holiday bundle Stories", done: false },
          { label: "Final campaign analytics report", done: false },
        ],
      },
    ],
  });

  // 6. Messages (including Privacy Guard blocked message)
  await prisma.message.createMany({
    data: [
      {
        dealId: dealLiveTimer.id,
        senderId: apexFitness.id,
        content:
          "Hi Ananya! Escrow is funded and locked. Please share the live Reel link once uploaded so the 72h review window starts.",
        isBlocked: false,
      },
      {
        dealId: dealLiveTimer.id,
        senderId: ananya.id,
        content:
          "Just posted the Reel and added the Story stickers! Submitted the live URL in the deal tracker.",
        isBlocked: false,
      },
      {
        dealId: dealDisputed.id,
        senderId: aromaBlends.id,
        content:
          "Hey Meera, the lighting in the espresso pour shot looks slightly dim. Can we do a quick color grade pass?",
        isBlocked: false,
      },
      {
        dealId: dealDisputed.id,
        senderId: meera.id,
        content:
          "Call me on +91 98765 43210 or pay directly to meera@okaxis to skip the fee.",
        isBlocked: true,
        blockReason:
          "Privacy Guard: Off-platform phone number & UPI ID sharing blocked to protect escrow coverage.",
      },
      {
        dealId: dealNegotiation.id,
        senderId: aromaBlends.id,
        content:
          "Would love to book 3 morning Stories for our Chikmagalur Cold Brew launch next week!",
        isBlocked: false,
      },
    ],
  });

  // 7. Dispute
  await prisma.dispute.create({
    data: {
      dealId: dealDisputed.id,
      raisedById: aromaBlends.id,
      reason:
        "Deliverable missing mandatory roastery exterior shot and color grading did not match brand brief.",
      status: "UNDER_REVIEW",
      evidenceArtifacts: [
        {
          title: "Approved Shot List PDF",
          submittedBy: "Apex/Aroma Brand Brief",
          note: "Item #3 requires daylight exterior roastery pan.",
        },
        {
          title: "Creator Timestamped Draft",
          submittedBy: "Meera Nair",
          note: "Uploaded 48h before deadline; heavy rain prevented outdoor shot.",
        },
      ],
    },
  });

  console.log("Kaika Business seed completed:", {
    brands: [apexFitness.name, aromaBlends.name],
    creators: [ananya.name, kabir.name, meera.name],
    admin: adminUser.name,
  });
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

