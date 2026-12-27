-- CreateEnum
CREATE TYPE "BannerPosition" AS ENUM ('HOME', 'SIDEBAR', 'MOBILE', 'OFF', 'PRODUCT', 'COACH', 'PLAN', 'ALL', 'STORES');

-- AlterTable
ALTER TABLE "stores" ALTER COLUMN "tax_rate" SET DEFAULT 10;

-- CreateTable
CREATE TABLE "banners" (
    "id" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "image_mobile" TEXT,
    "title" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "link" TEXT,
    "cta_text" TEXT,
    "cta_color" TEXT,
    "cta_bg" TEXT,
    "subtitle" TEXT,
    "campaign" TEXT,
    "click_count" INTEGER NOT NULL DEFAULT 0,
    "position" "BannerPosition"[] DEFAULT ARRAY[]::"BannerPosition"[],
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seo_metadata" (
    "id" TEXT NOT NULL,
    "page_path" TEXT NOT NULL,
    "page_title" TEXT,
    "content" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "show_in_footer" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT,
    "description" TEXT,
    "keywords" TEXT,
    "og_title" TEXT,
    "og_description" TEXT,
    "og_image" TEXT,
    "canonical" TEXT,
    "json_ld" JSONB,
    "no_index" BOOLEAN NOT NULL DEFAULT false,
    "no_follow" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seo_metadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'general',
    "value" JSONB NOT NULL,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "banners_is_active_starts_at_ends_at_idx" ON "banners"("is_active", "starts_at", "ends_at");

-- CreateIndex
CREATE UNIQUE INDEX "seo_metadata_page_path_key" ON "seo_metadata"("page_path");

-- CreateIndex
CREATE INDEX "seo_metadata_show_in_footer_is_published_sort_order_idx" ON "seo_metadata"("show_in_footer", "is_published", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "site_settings_key_key" ON "site_settings"("key");

-- CreateIndex
CREATE INDEX "site_settings_group_is_public_idx" ON "site_settings"("group", "is_public");
