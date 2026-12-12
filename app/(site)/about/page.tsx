import type { Metadata } from "next";
import { AboutScreen } from "@/components/about/about-screen";

export const metadata: Metadata = {
  title: "درباره سپندتن | پلتفرم هوشمند تناسب‌اندام",
  description:
    "سپندتن همراه هوشمند تمرین و تغذیه است؛ برنامه شخصی، پیگیری پیشرفت و مسیر پایدار برای بدن و هدف خودت.",
  openGraph: {
    title: "درباره سپندتن",
    description:
      "از آنبوردینگ تا پیگیری روزانه، تناسب‌اندام هوشمند به زبان فارسی.",
    locale: "fa_IR",
    type: "website",
  },
};

export default function AboutPage() {
  return <AboutScreen />;
}
