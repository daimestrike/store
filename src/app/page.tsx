import Link from "next/link";
import { ProductGrid } from "@/components/ProductGrid";
import { ProductThumb } from "@/components/ProductThumb";
import { SectionHeading } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { formatDate, rub } from "@/lib/format";
import {
  collectionProducts,
  countProducts,
  getBusinessTypes,
  getCatalogTree,
  getContent,
  getSettings,
} from "@/lib/repo";

function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}

export default async function HomePage() {
  const customer = await currentCustomer();
  const sections = getCatalogTree();
  const settings = getSettings();
  const productCount = countProducts();
  const business = getBusinessTypes();
  const news = getContent("news").slice(0, 3);
  const zones = settings.deliveryZones.filter((z) => z.freeFrom > 0);

  const popular = collectionProducts("popular", 8);
  const novelties = collectionProducts("new", 4);
  const promos = collectionProducts("promo", 4);

  return (
    <div className="container-page py-6">
      <section className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden bg-gradient-to-br from-brand-700 to-brand-500 p-6 text-white sm:p-8">
          <span className="badge bg-white/15 text-white">Оптовая площадка · заявка → менеджер</span>
          <h1 className="mt-3 max-w-2xl text-2xl font-black leading-tight sm:text-4xl">
            Упаковка, одноразовая посуда и хозтовары оптом — от 1 упаковки
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/85 sm:text-base">
            {productCount > 0 ? `${productCount.toLocaleString("ru-RU")} позиций в каталоге, ступенчатые` : "Ступенчатые"} цены
            по объёму и индивидуальные условия для постоянных клиентов. Оставьте заявку — менеджер подтвердит наличие,
            согласует цену и выставит счёт.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/catalog" className="btn btn-accent">
              Перейти в каталог
            </Link>
            <Link href="/register" className="btn bg-white/15 text-white hover:bg-white/25">
              Стать оптовым клиентом
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <div className="text-xl font-black">{sections.length}</div>
              <div className="text-white/75">{plural(sections.length, ["раздел", "раздела", "разделов"])} каталога</div>
            </div>
            <div>
              <div className="text-xl font-black">{productCount.toLocaleString("ru-RU")}</div>
              <div className="text-white/75">позиций в каталоге</div>
            </div>
            <div>
              <div className="text-xl font-black">от 1 уп.</div>
              <div className="text-white/75">минимальная партия</div>
            </div>
            <div>
              <div className="text-xl font-black">безнал</div>
              <div className="text-white/75">оплата по счёту</div>
            </div>
          </div>
        </div>

        <aside className="card p-5">
          <div className="text-sm font-bold text-ink-900">Условия работы</div>
          <ul className="mt-3 space-y-3 text-sm text-ink-500">
            {zones.map((z) => (
              <li key={z.code} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
                <span>
                  <b className="text-ink-900">{z.title}</b> — бесплатно от {rub(z.freeFrom)}, иначе {rub(z.cost)}.{" "}
                  {z.note}
                </span>
              </li>
            ))}
            {settings.workHours && (
              <li className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
                <span>
                  <b className="text-ink-900">Самовывоз</b> со склада, {settings.workHours}
                </span>
              </li>
            )}
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
              <span>
                <b className="text-ink-900">Оплата</b> — безналичный расчёт по счёту, полный пакет документов
              </span>
            </li>
          </ul>
          {settings.phone && (
            <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className="btn btn-ghost mt-4 w-full">
              {settings.phone}
            </a>
          )}
        </aside>
      </section>

      {productCount === 0 && (
        <section className="mt-6">
          <div className="card p-6 text-center">
            <div className="text-base font-bold text-ink-900">Каталог ещё не загружен</div>
            <p className="mx-auto mt-2 max-w-xl text-sm text-ink-500">
              Товары, разделы и цены загружаются из прайсов поставщика в формате Excel: войдите как сотрудник и
              откройте «Админка → Импорт каталога (Excel)».
            </p>
            <Link href="/staff-login" className="btn btn-primary mt-4">
              Вход для сотрудников
            </Link>
          </div>
        </section>
      )}

      <section className="mt-10">
        <SectionHeading
          title="Разделы каталога"
          description="Двухуровневый каталог: выберите раздел и уточните подкатегорию"
          href="/catalog"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((s) => (
            <Link key={s.id} href={`/catalog/${s.slug}`} className="card flex gap-3 p-3 hover:border-brand-300">
              <ProductThumb seed={s.slug} icon={s.icon} ratio="aspect-square" className="h-16 w-16 shrink-0" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{s.title}</span>
                <span className="mt-0.5 block text-xs text-ink-500">{s.children.length} подкатегорий</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading title="Популярные товары" description="Чаще всего заказывают оптовые клиенты" href="/collections/popular" />
        <ProductGrid products={popular} customer={customer} back="/" />
      </section>

      {(novelties.length > 0 || promos.length > 0) && (
        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          {novelties.length > 0 && (
            <div>
              <SectionHeading title="Новинки" href="/collections/new" />
              <ProductGrid products={novelties} customer={customer} back="/" cols="grid-cols-2" />
            </div>
          )}
          {promos.length > 0 && (
            <div>
              <SectionHeading title="Акции" href="/collections/promo" />
              <ProductGrid products={promos} customer={customer} back="/" cols="grid-cols-2" />
            </div>
          )}
        </section>
      )}

      <section className="mt-10">
        <SectionHeading
          title="Подбор товаров по типу бизнеса"
          description="Готовые наборы позиций под вашу отрасль"
          href="/business"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {business.map((b) => (
            <Link key={b.slug} href={`/business/${b.slug}`} className="card p-4 hover:border-brand-300">
              <div className="text-sm font-semibold text-ink-900">{b.title}</div>
              <div className="mt-1 text-xs text-ink-500">{b.description}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className={`mt-10 grid gap-6 ${news.length ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
        <div className="card p-6">
          <h2 className="text-lg font-black text-ink-900">Как устроена работа</h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ["1. Собираете корзину", "Количество указывается упаковками — шаг заказа кратен упаковке."],
              ["2. Оформляете заявку", "После регистрации указываете реквизиты, адрес и комментарий."],
              ["3. Менеджер подтверждает", "Проверяет наличие, применяет вашу цену и выставляет счёт."],
              ["4. Отгрузка", "Доставка в вашу зону или самовывоз со склада."],
            ].map(([title, text]) => (
              <li key={title}>
                <div className="text-sm font-bold text-ink-900">{title}</div>
                <div className="mt-1 text-sm text-ink-500">{text}</div>
              </li>
            ))}
          </ol>
        </div>
        {news.length > 0 && (
          <div className="card p-6">
            <h2 className="text-lg font-black text-ink-900">Новости</h2>
            <ul className="mt-4 space-y-4">
              {news.map((n) => (
                <li key={n.id}>
                  <Link href={`/news/${n.slug}`} className="text-sm font-semibold text-ink-900 hover:text-brand-700">
                    {n.title}
                  </Link>
                  <div className="mt-1 text-xs text-ink-500">{formatDate(n.publishedAt)}</div>
                  <p className="mt-1 text-sm text-ink-500">{n.excerpt}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
