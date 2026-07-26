import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { Breadcrumbs } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import { getPriceGroups } from "@/lib/repo";

const NAV = [
  { href: "/account", label: "Профиль и реквизиты" },
  { href: "/account/orders", label: "Мои заявки" },
  { href: "/account/favorites", label: "Избранное" },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await currentCustomer();
  if (!customer) redirect("/login?next=/account");
  const group = getPriceGroups().find((g) => g.id === customer.groupId);

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Личный кабинет" }]} />
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-3">
          <div className="card p-4">
            <div className="text-sm font-bold text-ink-900">{customer.companyName}</div>
            <div className="mt-1 text-xs text-ink-500">{customer.email}</div>
            {group && (
              <div className="mt-2 badge bg-brand-100 text-brand-700">
                Ценовая группа: {group.title}
              </div>
            )}
          </div>
          <nav className="card overflow-hidden">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="block border-b border-[#eef1f5] px-4 py-2.5 text-sm text-ink-700 last:border-0 hover:bg-brand-50 hover:text-brand-700"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={logout}>
            <button type="submit" className="btn btn-ghost w-full">Выйти</button>
          </form>
        </aside>
        <div>{children}</div>
      </div>
    </div>
  );
}
