"use client";

import { useActionState, useState } from "react";
import { createOrder, type OrderFormState } from "@/app/actions/order";
import { rub } from "@/lib/format";
import { Alert } from "./ui";
import type { Address, Customer, DeliveryZone } from "@/lib/types";

const initial: OrderFormState = {};

export function CheckoutForm({
  customer,
  zones,
  subtotal,
}: {
  customer: Customer;
  zones: DeliveryZone[];
  subtotal: number;
}) {
  const [state, action, pending] = useActionState(createOrder, initial);
  const [zone, setZone] = useState<string>(customer.addresses[0]?.zone ?? "city");
  const [address, setAddress] = useState<string>(
    customer.addresses[0] ? `${customer.addresses[0].city}, ${customer.addresses[0].street}` : "",
  );

  const selected = zones.find((z) => z.code === zone);
  const free = !selected || selected.freeFrom === 0 || subtotal >= selected.freeFrom;
  const deliveryCost = free ? 0 : (selected?.cost ?? 0);
  const shortfall = free ? 0 : (selected?.freeFrom ?? 0) - subtotal;

  const fillAddress = (a: Address) => {
    setZone(a.zone);
    setAddress(`${a.city}, ${a.street}`);
  };

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {state.error && <Alert kind="error">{state.error}</Alert>}

        <section className="card p-5">
          <h2 className="text-sm font-bold text-ink-900">Реквизиты плательщика</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="companyName">Компания</label>
              <input id="companyName" name="companyName" className="input" defaultValue={customer.companyName} />
            </div>
            <div>
              <label className="label" htmlFor="inn">ИНН</label>
              <input id="inn" name="inn" className="input" defaultValue={customer.inn} />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-bold text-ink-900">Контактное лицо</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="contactName">ФИО *</label>
              <input id="contactName" name="contactName" required className="input" defaultValue={customer.contactName} />
            </div>
            <div>
              <label className="label" htmlFor="phone">Телефон *</label>
              <input id="phone" name="phone" required className="input" defaultValue={customer.phone} />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-bold text-ink-900">Доставка</h2>
          <div className="mt-3 space-y-2">
            {zones.map((z) => (
              <label
                key={z.code}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${
                  zone === z.code ? "border-brand-400 bg-brand-50" : "border-[#e6eaf0]"
                }`}
              >
                <input
                  type="radio"
                  name="zone"
                  value={z.code}
                  checked={zone === z.code}
                  onChange={() => setZone(z.code)}
                  className="mt-0.5 accent-[#0f5fbd]"
                />
                <span>
                  <span className="block font-semibold text-ink-900">{z.title}</span>
                  <span className="block text-xs text-ink-500">
                    {z.freeFrom > 0 ? `бесплатно от ${rub(z.freeFrom)}, иначе ${rub(z.cost)} · ` : ""}
                    {z.note}
                  </span>
                </span>
              </label>
            ))}
          </div>

          {customer.addresses.length > 0 && zone !== "pickup" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {customer.addresses.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => fillAddress(a)}
                  className="btn btn-ghost btn-sm"
                >
                  {a.title}: {a.city}, {a.street}
                </button>
              ))}
            </div>
          )}

          {zone !== "pickup" && (
            <div className="mt-3">
              <label className="label" htmlFor="address">Адрес доставки *</label>
              <input
                id="address"
                name="address"
                required
                className="input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          )}

          <div className="mt-3">
            <label className="label" htmlFor="comment">Комментарий к заявке</label>
            <textarea id="comment" name="comment" rows={3} className="input" placeholder="Время разгрузки, пожелания по срокам, номер договора" />
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-40 lg:self-start">
        <div className="card p-4">
          <div className="flex justify-between text-sm">
            <span className="text-ink-500">Товары</span>
            <span className="font-semibold">{rub(subtotal)}</span>
          </div>
          <div className="mt-1 flex justify-between text-sm">
            <span className="text-ink-500">Доставка</span>
            <span className={`font-semibold ${free ? "text-emerald-600" : ""}`}>
              {free ? "бесплатно" : rub(deliveryCost)}
            </span>
          </div>
          {shortfall > 0 && (
            <div className="mt-2">
              <Alert kind="warn">До бесплатной доставки не хватает <b>{rub(shortfall)}</b></Alert>
            </div>
          )}
          <div className="mt-3 flex items-baseline justify-between border-t border-[#eef1f5] pt-3">
            <span className="text-sm text-ink-500">Итого</span>
            <span className="text-xl font-black text-ink-900">{rub(subtotal + deliveryCost)}</span>
          </div>
          <button type="submit" disabled={pending} className="btn btn-accent mt-4 w-full disabled:opacity-60">
            {pending ? "Отправляем…" : "Отправить заявку"}
          </button>
          <p className="mt-2 text-xs text-ink-500">
            Онлайн-оплата не требуется. Менеджер подтвердит наличие и выставит счёт на оплату.
          </p>
        </div>
      </aside>
    </form>
  );
}
