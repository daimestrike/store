export type Id = string;

export type StockStatus = "in" | "low" | "out";

export type Badge = "new" | "promo" | "best" | "special";

export interface Category {
  id: Id;
  slug: string;
  title: string;
  parentId: Id | null;
  sort: number;
  icon: string;
  description: string;
  seoTitle?: string;
  seoDescription?: string;
}

/** Ступенчатая цена: от N упаковок — цена за штуку. */
export interface PriceTier {
  minPacks: number;
  price: number;
}

export interface Product {
  id: Id;
  sku: string;
  slug: string;
  title: string;
  description: string;
  categoryId: Id;
  /** Единица упаковки, напр. "коробка" / "упаковка" / "мешок". */
  packUnit: string;
  /** Штук в упаковке. Шаг заказа кратен этому значению. */
  packQty: number;
  /** Базовая цена за штуку, руб. (розничная = закупочная × наценка). */
  price: number;
  /** Закупочная цена из прайса поставщика, руб. */
  purchasePrice?: number;
  /** Наценка, применённая при импорте, %. */
  markupPercent?: number;
  /** Код позиции в прайсе поставщика. */
  supplierCode?: string;
  /** Файл прайса, из которого пришла позиция. */
  source?: string;
  /** Пути к изображениям в /public. */
  images: string[];
  /** Минимальная партия в упаковках. */
  minPacks: number;
  size: string;
  material: string;
  color: string;
  brand: string;
  stock: StockStatus;
  badges: Badge[];
  businessTypes: string[];
  popularity: number;
  tiers: PriceTier[];
  createdAt: string;
  active: boolean;
}

export interface PriceGroup {
  id: Id;
  code: string;
  title: string;
  discountPercent: number;
}

/** Правило цены: индивидуальная цена клиента/группы или акция на период. */
export interface PriceRule {
  id: Id;
  kind: "personal" | "group" | "promo";
  productId: Id | null;
  categoryId: Id | null;
  customerId: Id | null;
  groupId: Id | null;
  price: number | null;
  discountPercent: number | null;
  dateFrom: string | null;
  dateTo: string | null;
  comment: string;
  active: boolean;
}

export interface Address {
  id: Id;
  title: string;
  zone: DeliveryZoneCode;
  city: string;
  street: string;
  comment: string;
}

export type DeliveryZoneCode = "city" | "region" | "pickup";

export interface Customer {
  id: Id;
  email: string;
  passwordHash: string;
  companyName: string;
  legalForm: string;
  inn: string;
  kpp: string;
  legalAddress: string;
  contactName: string;
  phone: string;
  groupId: Id | null;
  addresses: Address[];
  favorites: Id[];
  status: "active" | "blocked";
  managerNote: string;
  createdAt: string;
}

export interface StaffUser {
  id: Id;
  email: string;
  passwordHash: string;
  name: string;
  role: "admin" | "manager" | "content";
}

export interface OrderItem {
  productId: Id;
  sku: string;
  title: string;
  packUnit: string;
  packQty: number;
  packs: number;
  units: number;
  unitPrice: number;
  basePrice: number;
  total: number;
  priceNote: string;
}

export type OrderStatus = "new" | "processing" | "confirmed" | "done" | "canceled";

export interface OrderHistoryEntry {
  at: string;
  status: OrderStatus;
  author: string;
  comment: string;
}

export interface Order {
  id: Id;
  number: string;
  customerId: Id;
  items: OrderItem[];
  subtotal: number;
  deliveryZone: DeliveryZoneCode;
  deliveryCost: number;
  total: number;
  status: OrderStatus;
  comment: string;
  managerComment: string;
  managerId: Id | null;
  contact: {
    companyName: string;
    inn: string;
    contactName: string;
    phone: string;
    email: string;
    address: string;
  };
  history: OrderHistoryEntry[];
  createdAt: string;
}

export interface CartItem {
  productId: Id;
  packs: number;
}

export interface Cart {
  id: Id;
  customerId: Id | null;
  items: CartItem[];
  updatedAt: string;
}

export interface Session {
  id: Id;
  kind: "customer" | "staff";
  subjectId: Id;
  createdAt: string;
}

export interface ContentPage {
  id: Id;
  slug: string;
  title: string;
  type: "page" | "news";
  excerpt: string;
  body: string;
  published: boolean;
  publishedAt: string;
}

export interface DeliveryZone {
  code: DeliveryZoneCode;
  title: string;
  freeFrom: number;
  cost: number;
  note: string;
}

export interface Settings {
  shopName: string;
  phone: string;
  email: string;
  address: string;
  workHours: string;
  managerEmail: string;
  deliveryZones: DeliveryZone[];
}

export interface OutboxMessage {
  id: Id;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
}

export interface BusinessType {
  slug: string;
  title: string;
  icon: string;
  description: string;
}

export interface DB {
  categories: Category[];
  products: Product[];
  priceGroups: PriceGroup[];
  priceRules: PriceRule[];
  customers: Customer[];
  staff: StaffUser[];
  orders: Order[];
  carts: Cart[];
  sessions: Session[];
  content: ContentPage[];
  businessTypes: BusinessType[];
  settings: Settings;
  outbox: OutboxMessage[];
  counters: { order: number };
}
