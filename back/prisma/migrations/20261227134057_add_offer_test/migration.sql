/*
  Warnings:

  - You are about to drop the column `product_id` on the `cart_items` table. All the data in the column will be lost.
  - You are about to drop the column `variant_id` on the `cart_items` table. All the data in the column will be lost.
  - You are about to drop the column `discount_id` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `quantity` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `sale_count` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `sku` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `country_id` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `min_Price` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `store_id` on the `products` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[user_id,offer_id]` on the table `cart_items` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[user_id,idempotency_key]` on the table `checkouts` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[checkout_id,store_id]` on the table `orders` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[product_id,variant_key]` on the table `product_variants` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[gtin]` on the table `products` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `offer_id` to the `cart_items` table without a default value. This is not possible if the table is not empty.
  - Added the required column `variant_key` to the `product_variants` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ProductCondition" AS ENUM ('NEW', 'USED');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('PENDING', 'PAID', 'REFUNDED', 'CANCELLED');

-- DropForeignKey
ALTER TABLE "cart_items" DROP CONSTRAINT "cart_items_product_id_fkey";

-- DropForeignKey
ALTER TABLE "cart_items" DROP CONSTRAINT "cart_items_variant_id_fkey";

-- DropForeignKey
ALTER TABLE "product_variants" DROP CONSTRAINT "product_variants_discount_id_fkey";

-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_country_id_fkey";

-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_store_id_fkey";

-- DropIndex
DROP INDEX "cart_items_user_id_variant_id_key";

-- DropIndex
DROP INDEX "product_variants_sku_key";

-- DropIndex
DROP INDEX "products_min_Price_idx";

-- DropIndex
DROP INDEX "products_store_id_idx";

-- AlterTable
ALTER TABLE "cart_items" DROP COLUMN "product_id",
DROP COLUMN "variant_id",
ADD COLUMN     "offer_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "checkouts" ADD COLUMN     "idempotency_key" TEXT;

-- AlterTable
ALTER TABLE "discount_code_usages" ADD COLUMN     "checkout_id" TEXT,
ADD COLUMN     "service_order_id" TEXT;

-- AlterTable
ALTER TABLE "discount_codes" ADD COLUMN     "store_id" TEXT,
ALTER COLUMN "starts_at" SET DATA TYPE TIMESTAMPTZ(3),
ALTER COLUMN "ends_at" SET DATA TYPE TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "offerId" TEXT,
ADD COLUMN     "return_reserved_qty" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "payout_amount" DECIMAL(13,2) NOT NULL DEFAULT 0,
ADD COLUMN     "refunded_amount" DECIMAL(13,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "product_variants" DROP COLUMN "discount_id",
DROP COLUMN "price",
DROP COLUMN "quantity",
DROP COLUMN "sale_count",
DROP COLUMN "sku",
ADD COLUMN     "variant_key" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "products" DROP COLUMN "country_id",
DROP COLUMN "min_Price",
DROP COLUMN "store_id",
ADD COLUMN     "best_offer_id" TEXT,
ADD COLUMN     "condition" "ProductCondition" NOT NULL DEFAULT 'NEW',
ADD COLUMN     "countriesId" TEXT,
ADD COLUMN     "created_by_store_id" TEXT,
ADD COLUMN     "digital_file" TEXT,
ADD COLUMN     "gtin" TEXT,
ADD COLUMN     "in_stock" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_digital" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "min_price" DECIMAL(12,2),
ADD COLUMN     "offer_count" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "seller_sku" TEXT,
    "price" DECIMAL(12,2) NOT NULL,
    "effective_price" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "sale_count" INTEGER NOT NULL DEFAULT 0,
    "status" "OfferStatus" NOT NULL DEFAULT 'ACTIVE',
    "discount_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'PENDING',
    "order_id" TEXT NOT NULL,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "offers_product_id_status_effective_price_idx" ON "offers"("product_id", "status", "effective_price");

-- CreateIndex
CREATE INDEX "offers_store_id_status_idx" ON "offers"("store_id", "status");

-- CreateIndex
CREATE INDEX "offers_discount_id_idx" ON "offers"("discount_id");

-- CreateIndex
CREATE INDEX "offers_store_id_product_id_idx" ON "offers"("store_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "offers_variant_id_store_id_key" ON "offers"("variant_id", "store_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_invoice_number_key" ON "invoices"("invoice_number");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_order_id_key" ON "invoices"("order_id");

-- CreateIndex
CREATE INDEX "cart_items_offer_id_idx" ON "cart_items"("offer_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_items_user_id_offer_id_key" ON "cart_items"("user_id", "offer_id");

-- CreateIndex
CREATE UNIQUE INDEX "checkouts_user_id_idempotency_key_key" ON "checkouts"("user_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "discount_code_usages_discount_code_id_user_id_idx" ON "discount_code_usages"("discount_code_id", "user_id");

-- CreateIndex
CREATE INDEX "discount_codes_store_id_idx" ON "discount_codes"("store_id");

-- CreateIndex
CREATE INDEX "order_items_offerId_idx" ON "order_items"("offerId");

-- CreateIndex
CREATE INDEX "order_items_store_id_price_idx" ON "order_items"("store_id", "price");

-- CreateIndex
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");

-- CreateIndex
CREATE INDEX "order_items_variant_id_idx" ON "order_items"("variant_id");

-- CreateIndex
CREATE INDEX "orders_store_id_status_created_at_idx" ON "orders"("store_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "orders_created_at_idx" ON "orders"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "orders_checkout_id_store_id_key" ON "orders"("checkout_id", "store_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_product_id_variant_key_key" ON "product_variants"("product_id", "variant_key");

-- CreateIndex
CREATE UNIQUE INDEX "products_gtin_key" ON "products"("gtin");

-- CreateIndex
CREATE INDEX "products_created_by_store_id_idx" ON "products"("created_by_store_id");

-- CreateIndex
CREATE INDEX "products_min_price_idx" ON "products"("min_price");

-- CreateIndex
CREATE INDEX "products_status_category_id_in_stock_min_price_idx" ON "products"("status", "category_id", "in_stock", "min_price");

-- CreateIndex
CREATE INDEX "products_status_in_stock_sale_count_idx" ON "products"("status", "in_stock", "sale_count");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_created_by_store_id_fkey" FOREIGN KEY ("created_by_store_id") REFERENCES "stores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_countriesId_fkey" FOREIGN KEY ("countriesId") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_discount_id_fkey" FOREIGN KEY ("discount_id") REFERENCES "discount_codes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discount_codes" ADD CONSTRAINT "discount_codes_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE SET NULL ON UPDATE CASCADE;
