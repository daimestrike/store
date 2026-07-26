import Link from "next/link";
import { CatalogMenu } from "./CatalogMenu";
import { SearchBox } from "./SearchBox";
import { currentCustomer, currentStaff } from "@/lib/auth";
import { getCartView } from "@/lib/cart";
import { rub } from "@/lib/format";
import { getCatalogTree, getContent, getSettings } from "@/lib/repo";

const QUICK_LINKS = [
  { href: "/collections/popular", label: "Популярные" },
  { href: "/collections/new", label: "Новинки" },
  { href: "/collections/promo", label: "Акции" },
  { href: "/collections/special", label: "Спецпредложения" },
  { href: "/business", label: "Подбор по бизнесу" },
  { href: "/pages/dostavka", label: "Доставка" },
  { href: "/pages/optovye-usloviya", label: "Оптовые условия" },
];

export async function Header() {
  const settings = getSettings();
  const hasNews = getContent("news").length > 0;
  const logoText = settings.shopName.split(/\s+/)[0].slice(0, 3).toUpperCase();
  const [customer, staff, cart] = await Promise.all([currentCustomer(), currentStaff(), getCartView()]);
  const sections = getCatalogTree().map((s) => ({
    slug: s.slug,
    title: s.title,
    children: s.children.map((c) => ({ slug: c.slug, title: c.title })),
  }));

  return (
    <header className="sticky top-0 z-40 border-b border-[#e6eaf0] bg-white">
      <div className="hidden border-b border-[#eef1f5] bg-[#f9fafc] text-xs text-ink-500 md:block">
        <div className="container-page flex h-9 items-center justify-between">
          <div className="flex items-center gap-4">
            {settings.address && <span>{settings.address}</span>}
            {settings.workHours && <span>{settings.workHours}</span>}
          </div>
          <div className="flex items-center gap-4">
            <Link href="/pages/o-kompanii" className="hover:text-brand-700">
              О компании
            </Link>
            {hasNews && (
              <Link href="/news" className="hover:text-brand-700">
                Новости
              </Link>
            )}
            <Link href="/pages/garantiya" className="hover:text-brand-700">
              Гарантия
            </Link>
            {staff ? (
              <Link href="/admin" className="font-semibold text-brand-700">
                Админка · {staff.name}
              </Link>
            ) : (
              <Link href="/staff-login" className="hover:text-brand-700">
                Вход для сотрудников
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="container-page py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-black text-white">
              {logoText}
            </span>
            <span className="leading-tight">
              <span className="block text-base font-black text-ink-900">{settings.shopName}</span>
              <span className="block text-[11px] text-ink-500">упаковка и хозтовары оптом</span>
            </span>
          </Link>

          <div className="order-3 w-full md:order-2 md:w-auto md:flex-1">
            <div className="flex items-center gap-2">
              <div className="hidden sm:block">
                <CatalogMenu sections={sections} />
              </div>
              <div className="flex-1">
                <SearchBox />
              </div>
            </div>
          </div>

          <div className="order-2 ml-auto flex items-center gap-3 md:order-3">
            {settings.phone && (
              <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className="hidden text-right lg:block">
                <span className="block text-sm font-bold text-ink-900">{settings.phone}</span>
                <span className="block text-[11px] text-ink-500">приём заявок</span>
              </a>
            )}
            <Link
              href={customer ? "/account" : "/login"}
              className="btn btn-ghost btn-sm whitespace-nowrap"
              title={customer ? customer.companyName : "Вход для клиентов"}
            >
              {customer ? "Кабинет" : "Войти"}
            </Link>
            <Link href="/cart" className="btn btn-accent btn-sm whitespace-nowrap">
              Корзина
              {cart.count > 0 && (
                <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[11px]">
                  {cart.count} · {rub(cart.subtotal)}
                </span>
              )}
            </Link>
          </div>
        </div>

        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 sm:hidden">
          <CatalogMenu sections={sections} />
        </div>
      </div>

      <nav className="border-t border-[#eef1f5] bg-white">
        <div className="container-page flex gap-4 overflow-x-auto py-2 text-sm">
          {QUICK_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap text-ink-500 hover:text-brand-700">
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
