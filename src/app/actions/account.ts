"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/auth";
import { mutate, nextId } from "@/lib/db";
import type { DeliveryZoneCode } from "@/lib/types";

export interface ProfileState {
  error?: string;
  ok?: boolean;
}

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const customer = await currentCustomer();
  if (!customer) return { error: "Требуется вход" };

  const companyName = String(formData.get("companyName") ?? "").trim();
  const inn = String(formData.get("inn") ?? "").trim();
  if (companyName.length < 2) return { error: "Укажите название компании" };
  if (!/^\d{10}(\d{2})?$/.test(inn)) return { error: "ИНН — 10 или 12 цифр" };

  mutate((db) => {
    const c = db.customers.find((x) => x.id === customer.id);
    if (!c) return;
    c.companyName = companyName;
    c.legalForm = String(formData.get("legalForm") ?? c.legalForm).trim();
    c.inn = inn;
    c.kpp = String(formData.get("kpp") ?? "").trim();
    c.legalAddress = String(formData.get("legalAddress") ?? c.legalAddress).trim();
    c.contactName = String(formData.get("contactName") ?? c.contactName).trim();
    c.phone = String(formData.get("phone") ?? c.phone).trim();
  });

  revalidatePath("/account");
  return { ok: true };
}

export async function addAddress(formData: FormData) {
  const customer = await currentCustomer();
  if (!customer) redirect("/login?next=/account");
  const city = String(formData.get("city") ?? "").trim();
  const street = String(formData.get("street") ?? "").trim();
  if (!city || !street) return;

  mutate((db) => {
    const c = db.customers.find((x) => x.id === customer.id);
    if (!c) return;
    c.addresses.push({
      id: nextId("adr"),
      title: String(formData.get("title") ?? "Адрес доставки").trim() || "Адрес доставки",
      zone: (String(formData.get("zone") ?? "city") as DeliveryZoneCode) || "city",
      city,
      street,
      comment: String(formData.get("comment") ?? "").trim(),
    });
  });
  revalidatePath("/account");
}

export async function removeAddress(formData: FormData) {
  const customer = await currentCustomer();
  if (!customer) return;
  const id = String(formData.get("addressId") ?? "");
  mutate((db) => {
    const c = db.customers.find((x) => x.id === customer.id);
    if (!c) return;
    c.addresses = c.addresses.filter((a) => a.id !== id);
  });
  revalidatePath("/account");
}

export async function toggleFavorite(formData: FormData) {
  const customer = await currentCustomer();
  const productId = String(formData.get("productId") ?? "");
  if (!customer) {
    redirect(`/login?next=${encodeURIComponent(String(formData.get("back") || "/"))}`);
  }
  mutate((db) => {
    const c = db.customers.find((x) => x.id === customer.id);
    if (!c) return;
    c.favorites = c.favorites.includes(productId)
      ? c.favorites.filter((f) => f !== productId)
      : [...c.favorites, productId];
  });
  revalidatePath("/", "layout");
}
