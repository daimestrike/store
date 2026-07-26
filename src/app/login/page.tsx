import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { Breadcrumbs } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import type { SearchParams } from "@/lib/query-params";

export const metadata: Metadata = { title: "Вход для клиентов", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const next = (Array.isArray(sp.next) ? sp.next[0] : sp.next) ?? "/account";
  if (await currentCustomer()) redirect(next);

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Вход" }]} />
      <div className="mx-auto max-w-md">
        <h1 className="text-2xl font-black text-ink-900">Вход для клиентов</h1>
        <p className="mt-2 text-sm text-ink-500">
          Личный кабинет доступен юридическим лицам и ИП: индивидуальные цены, история заявок и повтор заказа.
        </p>
        <div className="card mt-4 p-5">
          <LoginForm next={next} />
        </div>
      </div>
    </div>
  );
}
