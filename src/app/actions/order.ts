"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/auth";
import { buildCartView, getCart, getWritableCart } from "@/lib/cart";
import { calcDelivery } from "@/lib/delivery";
import { mutate, nextId, getDb } from "@/lib/db";
import { sendMail } from "@/lib/mail";
import { getOrderById, getProductById, getSettings } from "@/lib/repo";
import { rub } from "@/lib/format";
import type { DeliveryZoneCode, Order, OrderItem } from "@/lib/types";

export interface OrderFormState {
  error?: string;
}

export async function createOrder(_prev: OrderFormState, formData: FormData): Promise<OrderFormState> {
  const customer = await currentCustomer();
  if (!customer) return { error: "Оформление доступно после входа в личный кабинет" };

  const cart = await getCart();
  const view = buildCartView(cart, customer);
  if (!view.lines.length) return { error: "Корзина пуста" };

  const zone = (String(formData.get("zone") ?? "city") as DeliveryZoneCode) || "city";
  const contactName = String(formData.get("contactName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const companyName = String(formData.get("companyName") ?? "").trim();
  const inn = String(formData.get("inn") ?? "").trim();
  const comment = String(formData.get("comment") ?? "").trim();

  if (!contactName || !phone) return { error: "Укажите контактное лицо и телефон" };
  if (zone !== "pickup" && !address) return { error: "Укажите адрес доставки" };

  const items: OrderItem[] = view.lines.map((l) => ({
    productId: l.product.id,
    sku: l.product.sku,
    title: l.product.title,
    packUnit: l.product.packUnit,
    packQty: l.product.packQty,
    packs: l.packs,
    units: l.units,
    unitPrice: l.unitPrice,
    basePrice: l.basePrice,
    total: l.total,
    priceNote: l.priceNote,
  }));

  const delivery = calcDelivery(view.subtotal, zone);
  const total = Math.round((view.subtotal + delivery.cost) * 100) / 100;
  const now = new Date().toISOString();

  const order: Order = {
    id: nextId("ord"),
    number: "",
    customerId: customer.id,
    items,
    subtotal: view.subtotal,
    deliveryZone: zone,
    deliveryCost: delivery.cost,
    total,
    status: "new",
    comment,
    managerComment: "",
    managerId: null,
    contact: {
      companyName: companyName || customer.companyName,
      inn: inn || customer.inn,
      contactName,
      phone,
      email: customer.email,
      address: zone === "pickup" ? "Самовывоз со склада" : address,
    },
    history: [{ at: now, status: "new", author: "Клиент", comment: "Заявка создана" }],
    createdAt: now,
  };

  mutate((db) => {
    db.counters.order += 1;
    order.number = `З-${db.counters.order}`;
    db.orders.push(order);
    const target = db.carts.find((c) => c.id === cart.id);
    if (target) {
      target.items = [];
      target.updatedAt = now;
    }
  });

  const settings = getSettings();
  const body =
    `Заявка ${order.number} от ${order.contact.companyName}\n\n` +
    order.items
      .map((i) => `${i.title} (${i.sku}) — ${i.packs} × ${i.packQty} шт = ${i.units} шт, ${rub(i.total)}`)
      .join("\n") +
    `\n\nТовары: ${rub(order.subtotal)}\nДоставка: ${order.deliveryCost ? rub(order.deliveryCost) : "бесплатно"}\n` +
    `Итого: ${rub(order.total)}\n\nКонтакт: ${order.contact.contactName}, ${order.contact.phone}\n` +
    `Адрес: ${order.contact.address}\nКомментарий: ${order.comment || "—"}`;

  sendMail(customer.email, `Заявка ${order.number} принята`, `Спасибо! ${body}\n\nМенеджер свяжется для подтверждения и выставит счёт.`);
  sendMail(settings.managerEmail, `Новая заявка ${order.number}`, body);

  revalidatePath("/", "layout");
  redirect(`/account/orders/${order.id}?created=1`);
}

export async function repeatOrder(formData: FormData) {
  const customer = await currentCustomer();
  if (!customer) redirect("/login?next=/account/orders");
  const orderId = String(formData.get("orderId") ?? "");
  const order = getOrderById(orderId);
  if (!order || order.customerId !== customer.id) redirect("/account/orders");

  const cart = await getWritableCart();
  mutate((db) => {
    const target = db.carts.find((c) => c.id === cart.id);
    if (!target) return;
    for (const item of order.items) {
      const product = getProductById(item.productId);
      if (!product || !product.active) continue;
      const line = target.items.find((i) => i.productId === item.productId);
      if (line) line.packs += item.packs;
      else target.items.push({ productId: item.productId, packs: item.packs });
    }
    target.updatedAt = new Date().toISOString();
  });

  revalidatePath("/", "layout");
  redirect("/cart");
}

export async function cancelOrder(formData: FormData) {
  const customer = await currentCustomer();
  if (!customer) redirect("/login");
  const orderId = String(formData.get("orderId") ?? "");
  mutate(() => {
    const order = getDb().orders.find((o) => o.id === orderId);
    if (!order || order.customerId !== customer.id) return;
    if (order.status === "done" || order.status === "canceled") return;
    order.status = "canceled";
    order.history.push({
      at: new Date().toISOString(),
      status: "canceled",
      author: "Клиент",
      comment: "Заявка отменена клиентом",
    });
  });
  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${orderId}`);
}
