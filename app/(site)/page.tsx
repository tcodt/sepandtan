import type { Metadata } from "next";

import { HashScroll } from "@/components/common/hash-scroll";
import Plans from "@/components/common/plans";
import { HomeHero } from "@/components/home/home-hero";
import { HomeFeatures } from "@/components/home/home-features";
import { HomeHowItWorks } from "@/components/home/home-how-it-works";
import { HomeFinalCta } from "@/components/home/home-final-cta";
import { HomeExperience } from "@/components/home/home-experience";
import { HomeAthletesGallery } from "@/components/home/home-athletes-gallery";

export const metadata: Metadata = {
  title: "سپندتن | برنامه هوشمند تمرین و تغذیه",
  description:
    "سپندتن پلتفرم هوشمند تناسب‌اندام است؛ برنامه شخصی تمرین و تغذیه، پیگیری روزانه پیشرفت و همراهی مربی — مسیرت را از امروز بساز.",
  openGraph: {
    title: "سپندتن | تناسب‌اندام هوشمند",
    description:
      "برنامه شخصی، پیگیری واقعی و جامعه ورزشکاران سپندتن. همین امروز شروع کن.",
    locale: "fa_IR",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <div dir="rtl" className="bg-background">
      <HomeHero />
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
