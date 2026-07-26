import { getSettings } from "./repo";
import type { DeliveryZoneCode } from "./types";

export interface DeliveryCalc {
  zone: DeliveryZoneCode;
  title: string;
  cost: number;
  free: boolean;
  freeFrom: number;
  /** Сколько не хватает до бесплатной доставки, руб. 0 — порог достигнут. */
  shortfall: number;
  note: string;
}

export function calcDelivery(subtotal: number, zone: DeliveryZoneCode): DeliveryCalc {
  const zones = getSettings().deliveryZones;
  const z = zones.find((x) => x.code === zone) ?? zones[0];
  const free = z.freeFrom === 0 || subtotal >= z.freeFrom;
  return {
    zone: z.code,
    title: z.title,
    cost: free ? 0 : z.cost,
    free,
    freeFrom: z.freeFrom,
    shortfall: free ? 0 : Math.max(0, Math.round((z.freeFrom - subtotal) * 100) / 100),
    note: z.note,
  };
}

/** Подсказки по всем зонам — для корзины. */
export function deliveryOverview(subtotal: number): DeliveryCalc[] {
  return getSettings().deliveryZones.map((z) => calcDelivery(subtotal, z.code));
}
