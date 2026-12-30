"use client";

import {
  BANNER_SLOTS,
  PositionBanners,
} from "@/components/cms/position-banners";

/** Home hero banners — positions HOME + ALL */
export function HomeBanners() {
  return (
    <PositionBanners
      positions={BANNER_SLOTS.home}
      layout="hero"
      className="py-4 sm:py-6"
      preferMobileImage
    />
  );
}
