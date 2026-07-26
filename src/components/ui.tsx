import Link from "next/link";

export function Breadcrumbs({ items }: { items: Array<{ href?: string; label: string }> }) {
  return (
    <nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-1 py-3 text-xs text-ink-500">
      <Link href="/" className="hover:text-brand-700">
        Главная
      </Link>
      {items.map((i, idx) => (
        <span key={`${i.label}-${idx}`} className="flex items-center gap-1">
          <span>/</span>
          {i.href ? (
            <Link href={i.href} className="hover:text-brand-700">
              {i.label}
            </Link>
          ) : (
            <span className="text-ink-700">{i.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Pagination({
  page,
  pages,
  makeHref,
}: {
  page: number;
  pages: number;
  makeHref: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const window = 2;
  const nums: number[] = [];
  for (let i = 1; i <= pages; i += 1) {
    if (i === 1 || i === pages || (i >= page - window && i <= page + window)) nums.push(i);
  }

  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1" aria-label="Пагинация">
      {page > 1 && (
        <Link href={makeHref(page - 1)} className="btn btn-ghost btn-sm">
          Назад
        </Link>
      )}
      {nums.map((n, idx) => (
        <span key={n} className="flex items-center gap-1">
          {idx > 0 && nums[idx - 1] !== n - 1 && <span className="px-1 text-ink-500">…</span>}
          <Link
            href={makeHref(n)}
            aria-current={n === page ? "page" : undefined}
            className={`btn btn-sm ${n === page ? "btn-primary" : "btn-ghost"}`}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link href={makeHref(page + 1)} className="btn btn-ghost btn-sm">
          Вперёд
        </Link>
      )}
    </nav>
  );
}

export function SectionHeading({
  title,
  description,
  href,
  linkLabel = "Смотреть все",
}: {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-xl font-black text-ink-900 sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 text-sm text-ink-500">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="link text-sm font-semibold">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="card p-8 text-center">
      <div className="text-base font-bold text-ink-900">{title}</div>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-ink-500">{description}</p>}
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

export function Alert({ kind = "info", children }: { kind?: "info" | "error" | "success" | "warn"; children: React.ReactNode }) {
  const styles: Record<string, string> = {
    info: "bg-brand-50 text-brand-800 border-brand-200",
    error: "bg-rose-50 text-rose-700 border-rose-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warn: "bg-amber-50 text-amber-800 border-amber-200",
  };
  return <div className={`rounded-lg border px-3 py-2 text-sm ${styles[kind]}`}>{children}</div>;
}
