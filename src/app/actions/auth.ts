"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { attachCartToCustomer } from "@/lib/cart";
import { endSession, startSession } from "@/lib/auth";
import { mutate, nextId } from "@/lib/db";
import { getDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getCustomerByEmail, getSettings, getStaffByEmail } from "@/lib/repo";
import { sendMail } from "@/lib/mail";
import type { Customer } from "@/lib/types";

export interface FormState {
  error?: string;
  ok?: boolean;
}

const registerSchema = z.object({
  email: z.string().email("Укажите корректный e-mail"),
  password: z.string().min(6, "Пароль — минимум 6 символов"),
  companyName: z.string().min(2, "Укажите название компании"),
  legalForm: z.string().min(2, "Укажите форму организации"),
  inn: z.string().regex(/^\d{10}(\d{2})?$/, "ИНН — 10 или 12 цифр"),
  kpp: z.string().optional().default(""),
  legalAddress: z.string().min(5, "Укажите юридический адрес"),
  contactName: z.string().min(2, "Укажите контактное лицо"),
  phone: z.string().min(6, "Укажите телефон"),
  city: z.string().min(2, "Укажите город"),
  street: z.string().min(3, "Укажите адрес доставки"),
  zone: z.enum(["city", "region", "pickup"]),
});

export async function registerCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = registerSchema.safeParse({
    ...raw,
    zone: raw.zone || "city",
    kpp: raw.kpp || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте заполнение полей" };
  }
  const data = parsed.data;
  if (getCustomerByEmail(data.email)) {
    return { error: "Клиент с таким e-mail уже зарегистрирован" };
  }

  const customer: Customer = {
    id: nextId("cus"),
    email: data.email.toLowerCase(),
    passwordHash: hashPassword(data.password),
    companyName: data.companyName,
    legalForm: data.legalForm,
    inn: data.inn,
    kpp: data.kpp ?? "",
    legalAddress: data.legalAddress,
    contactName: data.contactName,
    phone: data.phone,
    groupId: "g1",
    addresses: [
      {
        id: nextId("adr"),
        title: "Основной адрес",
        zone: data.zone,
        city: data.city,
        street: data.street,
        comment: "",
      },
    ],
    favorites: [],
    status: "active",
    managerNote: "",
    createdAt: new Date().toISOString(),
  };

  mutate((db) => db.customers.push(customer));
  sendMail(
    customer.email,
    `Регистрация в ${getSettings().shopName}`,
    `Здравствуйте, ${customer.contactName}!\n\nВаш аккаунт создан. Менеджер свяжется с вами для согласования условий и ценовой группы.`,
  );
  sendMail(
    getSettings().managerEmail,
    "Новый B2B-клиент",
    `Зарегистрирован клиент: ${customer.companyName}, ИНН ${customer.inn}, ${customer.contactName}, ${customer.phone}.`,
  );

  await startSession("customer", customer.id);
  await attachCartToCustomer(customer.id);
  revalidatePath("/", "layout");

  const next = String(formData.get("next") || "/account");
  redirect(next);
}

export async function loginCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const customer = getCustomerByEmail(email);
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    return { error: "Неверный e-mail или пароль" };
  }
  if (customer.status === "blocked") {
    return { error: "Доступ приостановлен, свяжитесь с менеджером" };
  }
  await startSession("customer", customer.id);
  await attachCartToCustomer(customer.id);
  revalidatePath("/", "layout");
  redirect(String(formData.get("next") || "/account"));
}

/**
 * Адреса сотрудников, которым вход разрешён по одному e-mail, без пароля.
 * Задаётся переменной STAFF_PASSWORDLESS_EMAILS (через запятую).
 * Пароль для таких адресов не проверяется — включать только осознанно.
 */
function passwordlessEmails(): string[] {
  return (process.env.STAFF_PASSWORDLESS_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function loginStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const allowlist = passwordlessEmails();
  const passwordless = allowlist.includes(email.toLowerCase());

  let staff = getStaffByEmail(email);

  // Разрешённому адресу заводим учётную запись администратора при первом входе.
  if (!staff && passwordless) {
    const created = {
      id: nextId("s"),
      email: email.toLowerCase(),
      passwordHash: hashPassword(nextId("tmp")),
      name: email.split("@")[0],
      role: "admin" as const,
    };
    mutate((db) => db.staff.push(created));
    staff = getDb().staff.find((s) => s.id === created.id);
  }

  if (!staff) return { error: "Неверный e-mail или пароль" };
  if (!passwordless && !verifyPassword(password, staff.passwordHash)) {
    return { error: "Неверный e-mail или пароль" };
  }

  await startSession("staff", staff.id);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function logout() {
  await endSession();
  revalidatePath("/", "layout");
  redirect("/");
}
