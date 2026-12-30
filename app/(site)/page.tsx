import type { Metadata } from "next";

import { HashScroll } from "@/components/common/hash-scroll";
import Plans from "@/components/common/plans";
import { HomeHero } from "@/components/home/home-hero";
import { HomeBanners } from "@/components/home/home-banners";
import { HomeFeatures } from "@/components/home/home-features";
import { HomeHowItWorks } from "@/components/home/home-how-it-works";
import { HomeFinalCta } from "@/components/home/home-final-cta";
import { HomeExperience } from "@/components/home/home-experience";
import { HomeAthletesGallery } from "@/components/home/home-athletes-gallery";
import { buildMetadataForPath } from "@/lib/seo/build-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataForPath("/", {
    title: "سپندتن | برنامه هوشمند تمرین و تغذیه",
    description:
      "سپندتن پلتفرم هوشمند تناسب‌اندام است؛ برنامه شخصی تمرین و تغذیه، پیگیری روزانه پیشرفت و همراهی مربی.",
  });
}

export default function HomePage() {
  return (
    <div dir="rtl" className="bg-background">
      <HomeHero />
      <HomeBanners />
      <HashScroll />
      <HomeFeatures />
      <HomeExperience />
      <HomeHowItWorks />
      <HomeAthletesGallery />
      <Plans />
      <HomeFinalCta />
    </div>
  );
}
