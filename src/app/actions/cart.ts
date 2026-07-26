"use server";

import { revalidatePath } from "next/cache";
import { getWritableCart } from "@/lib/cart";
import { mutate } from "@/lib/db";
import { getProductById } from "@/lib/repo";

function clampPacks(value: number, min: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(9999, Math.floor(value)));
}

export async function addToCart(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const product = getProductById(productId);
  if (!product) return;
  const packs = clampPacks(Number(formData.get("packs") ?? product.minPacks), product.minPacks);

  const cart = await getWritableCart();
  mutate((db) => {
    const target = db.carts.find((c) => c.id === cart.id);
    if (!target) return;
    const line = target.items.find((i) => i.productId === productId);
    if (line) line.packs = clampPacks(line.packs + packs, product.minPacks);
    else target.items.push({ productId, packs });
    target.updatedAt = new Date().toISOString();
  });

  revalidatePath("/", "layout");
}

export async function setPacks(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const product = getProductById(productId);
  if (!product) return;
  const packs = clampPacks(Number(formData.get("packs") ?? product.minPacks), 0);

  const cart = await getWritableCart();
  mutate((db) => {
    const target = db.carts.find((c) => c.id === cart.id);
    if (!target) return;
    const idx = target.items.findIndex((i) => i.productId === productId);
    if (idx < 0) return;
    if (packs < product.minPacks) target.items.splice(idx, 1);
    else target.items[idx].packs = packs;
    target.updatedAt = new Date().toISOString();
  });

  revalidatePath("/", "layout");
}

export async function removeFromCart(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const cart = await getWritableCart();
  mutate((db) => {
    const target = db.carts.find((c) => c.id === cart.id);
    if (!target) return;
    const idx = target.items.findIndex((i) => i.productId === productId);
    if (idx >= 0) target.items.splice(idx, 1);
    target.updatedAt = new Date().toISOString();
  });
  revalidatePath("/", "layout");
}

export async function clearCart() {
  const cart = await getWritableCart();
  mutate((db) => {
    const target = db.carts.find((c) => c.id === cart.id);
    if (target) {
      target.items = [];
      target.updatedAt = new Date().toISOString();
    }
  });
  revalidatePath("/", "layout");
}
