import { hashPassword } from "./password";
import type { ContentPage, DB, PriceGroup } from "./types";

/**
 * Стартовое состояние магазина: каталог пустой.
 * Товары, разделы и подкатегории приходят только из прайсов поставщика
 * через «Админка → Импорт каталога (Excel)».
 */

const BUSINESS_TYPES = [
  { slug: "cafe", title: "Кафе и рестораны", icon: "coffee", description: "Посуда, упаковка для доставки, салфетки и химия для кухни." },
  { slug: "shop", title: "Магазин и супермаркет", icon: "shop", description: "Пакеты, фасовка, ценникодержатели и чековая лента." },
  { slug: "bakery", title: "Пекарня и кондитерская", icon: "bakery", description: "Коробки для тортов, крафт-пакеты, подложки и ленты." },
  { slug: "delivery", title: "Доставка еды", icon: "delivery", description: "Ланч-боксы, контейнеры, стретч и термоупаковка." },
  { slug: "factory", title: "Производство и склад", icon: "factory", description: "Гофрокороб, стретч-плёнка, скотч, шпагат и стяжки." },
  { slug: "cleaning", title: "Клининг", icon: "cleaning", description: "Химия, перчатки, мешки, инвентарь и микрофибра." },
  { slug: "hotel", title: "Отели и хостелы", icon: "hotel", description: "Гигиена, диспенсеры, мыло и одноразовая продукция." },
  { slug: "event", title: "Event и праздники", icon: "event", description: "Одноразовая посуда, декор, ленты и подарочная упаковка." },
  { slug: "office", title: "Офис", icon: "office", description: "Канцтовары, бумага, гигиена и уборка." },
];

/** Ценовые группы — скидка к базовой цене, назначается клиенту менеджером. */
const PRICE_GROUPS: PriceGroup[] = [
  { id: "g1", code: "base", title: "Базовая", discountPercent: 0 },
  { id: "g2", code: "partner", title: "Партнёр", discountPercent: 4 },
  { id: "g3", code: "network", title: "Сеть", discountPercent: 8 },
  { id: "g4", code: "distributor", title: "Дистрибьютор", discountPercent: 12 },
];

/** Заготовки обязательных страниц — тексты заполняются в «Админка → Контент». */
const CONTENT: ContentPage[] = [
  {
    id: "ct1",
    slug: "o-kompanii",
    title: "О компании",
    type: "page",
    excerpt: "Коротко о компании, складе и условиях работы.",
    body: "Текст страницы заполняется в админке: Контент → О компании.",
    published: true,
    publishedAt: new Date().toISOString(),
  },
  {
    id: "ct2",
    slug: "dostavka",
    title: "Доставка и оплата",
    type: "page",
    excerpt: "Зоны доставки, пороги бесплатной доставки, порядок оплаты.",
    body:
      "Условия доставки и пороги задаются в админке: Настройки магазина.\n\n" +
      "Подробный текст страницы — в разделе Контент → Доставка и оплата.",
    published: true,
    publishedAt: new Date().toISOString(),
  },
  {
    id: "ct3",
    slug: "garantiya",
    title: "Гарантия и возврат",
    type: "page",
    excerpt: "Порядок работы с претензиями по качеству и количеству.",
    body: "Текст страницы заполняется в админке: Контент → Гарантия и возврат.",
    published: true,
    publishedAt: new Date().toISOString(),
  },
  {
    id: "ct4",
    slug: "optovye-usloviya",
    title: "Оптовые условия",
    type: "page",
    excerpt: "Минимальная партия, ступенчатые цены, ценовые группы.",
    body:
      "Минимальная партия — 1 упаковка. Цена за штуку снижается при увеличении объёма заказа.\n\n" +
      "Клиентам с регулярными закупками менеджер назначает ценовую группу со скидкой к базовой цене. " +
      "На отдельные позиции может устанавливаться индивидуальная цена — она видна в каталоге после входа в личный кабинет.\n\n" +
      "Текст страницы редактируется в админке: Контент → Оптовые условия.",
    published: true,
    publishedAt: new Date().toISOString(),
  },
  {
    id: "ct5",
    slug: "politika-konfidencialnosti",
    title: "Политика обработки персональных данных",
    type: "page",
    excerpt: "Какие данные собираются при регистрации и оформлении заявок.",
    body:
      "При регистрации и оформлении заявки собираются: наименование организации, ИНН и КПП, юридический адрес, " +
      "контактное лицо, телефон, e-mail и адреса доставки.\n\n" +
      "Данные используются только для обработки заявок, выставления документов и связи с клиентом, " +
      "третьим лицам не передаются.\n\n" +
      "Полный текст политики в соответствии с 152-ФЗ заполняется в админке: Контент → Политика обработки персональных данных.",
    published: true,
    publishedAt: new Date().toISOString(),
  },
];

export function buildSeed(): DB {
  return {
    categories: [],
    products: [],
    priceGroups: PRICE_GROUPS,
    priceRules: [],
    customers: [],
    staff: [
      {
        id: "s1",
        email: process.env.ADMIN_EMAIL ?? "admin@store-rbs.ru",
        passwordHash: hashPassword(process.env.ADMIN_PASSWORD ?? "admin123"),
        name: "Администратор",
        role: "admin",
      },
      {
        id: "s2",
        email: "manager@store-rbs.ru",
        passwordHash: hashPassword("manager123"),
        name: "Менеджер",
        role: "manager",
      },
      {
        id: "s3",
        email: "content@store-rbs.ru",
        passwordHash: hashPassword("content123"),
        name: "Контент-менеджер",
        role: "content",
      },
    ],
    orders: [],
    carts: [],
    sessions: [],
    content: CONTENT,
    businessTypes: BUSINESS_TYPES,
    settings: {
      shopName: process.env.SHOP_NAME ?? "РБС СТОР",
      phone: "",
      email: "",
      address: "",
      workHours: "",
      managerEmail: process.env.MANAGER_EMAIL ?? "zakaz@store-rbs.ru",
      deliveryZones: [
        { code: "city", title: "Доставка по городу", freeFrom: 5000, cost: 400, note: "" },
        { code: "region", title: "Доставка по области", freeFrom: 15000, cost: 1200, note: "" },
        { code: "pickup", title: "Самовывоз со склада", freeFrom: 0, cost: 0, note: "" },
      ],
    },
    outbox: [],
    counters: { order: 1000 },
  };
}
