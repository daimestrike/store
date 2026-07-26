import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { canManageCatalog, canManageOrders, currentStaff } from "@/lib/auth";

export const metadata = { title: "Админка", robots: { index: false } };

const ROLE_LABEL: Record<string, string> = {
  admin: "Администратор",
  manager: "Менеджер",
  content: "Контент-менеджер",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await currentStaff();
  if (!staff) redirect("/staff-login");

  const nav: Array<{ href: string; label: string }> = [{ href: "/admin", label: "Сводка" }];
  if (canManageCatalog(staff)) {
    nav.push({ href: "/admin/products", label: "Товары" });
    nav.push({ href: "/admin/prices", label: "Цены и акции" });
    nav.push({ href: "/admin/import-catalog", label: "Импорт каталога (Excel)" });
    nav.push({ href: "/admin/import", label: "Импорт цен (CSV)" });
    nav.push({ href: "/admin/content", label: "Контент" });
  }
  if (canManageOrders(staff)) {
    nav.push({ href: "/admin/orders", label: "Заявки" });
    nav.push({ href: "/admin/customers", label: "Клиенты" });
  }
  if (staff.role === "admin") {
    nav.push({ href: "/admin/settings", label: "Настройки магазина" });
  }

  return (
    <div className="container-page py-5 pb-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-ink-500">Админка</div>
          <div className="text-sm text-ink-700">
            {staff.name} · {ROLE_LABEL[staff.role]}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/" className="btn btn-ghost btn-sm">
            На витрину
          </Link>
          <form action={logout}>
            <button type="submit" className="btn btn-ghost btn-sm">
              Выйти
            </button>
          </form>
        </div>
      </div>

      <nav className="card mb-4 flex gap-1 overflow-x-auto p-1">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-brand-50 hover:text-brand-700"
          >
            {n.label}
          </Link>
        ))}
      </nav>

      {children}
    </div>
  );
}
