import Link from "next/link";
import { getCatalogTree, getContent, getSettings } from "@/lib/repo";

export function Footer() {
  const settings = getSettings();
  const sections = getCatalogTree();
  const hasNews = getContent("news").length > 0;

  return (
    <footer className="mt-12 border-t border-[#e6eaf0] bg-white">
      <div className="container-page grid gap-8 py-10 md:grid-cols-4">
        <div>
          <div className="text-base font-black text-ink-900">{settings.shopName}</div>
          <p className="mt-2 text-sm text-ink-500">
            Оптовая продажа упаковки, одноразовой посуды и хозтоваров. Продажа от 1 упаковки, работа по безналичному
            расчёту с полным пакетом документов.
          </p>
          <div className="mt-3 text-sm">
            {settings.phone && <div className="font-bold text-ink-900">{settings.phone}</div>}
            {settings.email && <div className="text-ink-500">{settings.email}</div>}
            {settings.address && <div className="text-ink-500">{settings.address}</div>}
            {settings.workHours && <div className="text-ink-500">{settings.workHours}</div>}
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="text-sm font-bold text-ink-900">Каталог</div>
          <ul className="mt-3 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {sections.map((s) => (
              <li key={s.id}>
                <Link href={`/catalog/${s.slug}`} className="text-ink-500 hover:text-brand-700">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="text-sm font-bold text-ink-900">Покупателям</div>
          <ul className="mt-3 space-y-1 text-sm">
            <li><Link href="/pages/o-kompanii" className="text-ink-500 hover:text-brand-700">О компании</Link></li>
            <li><Link href="/pages/dostavka" className="text-ink-500 hover:text-brand-700">Доставка и оплата</Link></li>
            <li><Link href="/pages/garantiya" className="text-ink-500 hover:text-brand-700">Гарантия и возврат</Link></li>
            <li><Link href="/pages/optovye-usloviya" className="text-ink-500 hover:text-brand-700">Оптовые условия</Link></li>
            <li><Link href="/pages/politika-konfidencialnosti" className="text-ink-500 hover:text-brand-700">Политика обработки данных</Link></li>
            {hasNews && <li><Link href="/news" className="text-ink-500 hover:text-brand-700">Новости</Link></li>}
            <li><Link href="/business" className="text-ink-500 hover:text-brand-700">Подбор по типу бизнеса</Link></li>
            <li><Link href="/register" className="text-ink-500 hover:text-brand-700">Стать клиентом</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#eef1f5]">
        <div className="container-page flex flex-col gap-1 py-4 text-xs text-ink-500 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {settings.shopName}. Цены не являются публичной офертой.</span>
          <span>Обработка персональных данных — в соответствии с 152-ФЗ.</span>
        </div>
      </div>
    </footer>
  );
}
