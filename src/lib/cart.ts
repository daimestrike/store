import { cookies } from "next/headers";
import { currentCustomer } from "./auth";
import { getDb, mutate, nextId } from "./db";
import { lineTotal, packPrice, resolvePrice } from "./pricing";
import { getProductById } from "./repo";
import type { Cart, Customer, Product } from "./types";

export const CART_COOKIE = "upak_cart";

const EMPTY_CART: Cart = { id: "", customerId: null, items: [], updatedAt: "" };

async function findCart(): Promise<Cart> {
  const db = getDb();
  const customer = await currentCustomer();
  if (customer) {
    const own = db.carts.find((c) => c.customerId === customer.id);
    if (own) return own;
  }
  const jar = await cookies();
  const cid = jar.get(CART_COOKIE)?.value;
  if (cid) {
    const found = db.carts.find((c) => c.id === cid);
    if (found) return found;
  }
  return EMPTY_CART;
}

export async function getCart(): Promise<Cart> {
  return findCart();
}

/** Корзина для записи: создаёт запись и cookie при необходимости. Только из server actions. */
export async function getWritableCart(): Promise<Cart> {
  const existing = await findCart();
  if (existing.id) return existing;

  const customer = await currentCustomer();
  const cart: Cart = {
    id: nextId("cart"),
    customerId: customer?.id ?? null,
    items: [],
    updatedAt: new Date().toISOString(),
  };
  mutate((db) => db.carts.push(cart));
  const jar = await cookies();
  jar.set(CART_COOKIE, cart.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
  return cart;
}

/** Привязка гостевой корзины к клиенту после входа/регистрации. */
export async function attachCartToCustomer(customerId: string) {
  const jar = await cookies();
  const cid = jar.get(CART_COOKIE)?.value;
  mutate((db) => {
    const own = db.carts.find((c) => c.customerId === customerId);
    const guest = cid ? db.carts.find((c) => c.id === cid) : undefined;
    if (!guest) return;
    if (own && own.id !== guest.id) {
      for (const item of guest.items) {
        const existing = own.items.find((i) => i.productId === item.productId);
        if (existing) existing.packs += item.packs;
        else own.items.push({ ...item });
      }
      const idx = db.carts.findIndex((c) => c.id === guest.id);
      if (idx >= 0) db.carts.splice(idx, 1);
    } else {
      guest.customerId = customerId;
    }
  });
  const db = getDb();
  const target = db.carts.find((c) => c.customerId === customerId);
  if (target) {
    jar.set(CART_COOKIE, target.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
  }
}

export interface CartLine {
  product: Product;
  packs: number;
  units: number;
  unitPrice: number;
  basePrice: number;
  priceNote: string;
  priceKind: string;
  packPrice: number;
  total: number;
}

export interface CartView {
  id: string;
  lines: CartLine[];
  subtotal: number;
  totalPacks: number;
  totalUnits: number;
  savings: number;
  count: number;
}

export function buildCartView(cart: Cart, customer: Customer | null): CartView {
  const lines: CartLine[] = [];
  for (const item of cart.items) {
    const product = getProductById(item.productId);
    if (!product || !product.active) continue;
    const price = resolvePrice(product, item.packs, customer);
    lines.push({
      product,
      packs: item.packs,
      units: item.packs * product.packQty,
      unitPrice: price.unitPrice,
      basePrice: price.basePrice,
      priceNote: price.note,
      priceKind: price.kind,
      packPrice: packPrice(product, price.unitPrice),
      total: lineTotal(product, price.unitPrice, item.packs),
    });
  }
  const subtotal = Math.round(lines.reduce((s, l) => s + l.total, 0) * 100) / 100;
  const baseTotal = Math.round(lines.reduce((s, l) => s + l.basePrice * l.units, 0) * 100) / 100;
  return {
    id: cart.id,
    lines,
    subtotal,
    totalPacks: lines.reduce((s, l) => s + l.packs, 0),
    totalUnits: lines.reduce((s, l) => s + l.units, 0),
    savings: Math.round((baseTotal - subtotal) * 100) / 100,
    count: lines.length,
  };
}

export async function getCartView(): Promise<CartView> {
  const [cart, customer] = await Promise.all([getCart(), currentCustomer()]);
  return buildCartView(cart, customer);
}
