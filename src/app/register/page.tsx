import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { Breadcrumbs } from "@/components/ui";
import { currentCustomer } from "@/lib/auth";
import type { SearchParams } from "@/lib/query-params";
import { getSettings } from "@/lib/repo";

export const metadata: Metadata = {
  title: "Регистрация оптового клиента",
  description: "Регистрация B2B-клиента: реквизиты, контакты и адрес доставки. После регистрации доступно оформление заявок.",
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const next = (Array.isArray(sp.next) ? sp.next[0] : sp.next) ?? "/account";
  if (await currentCustomer()) redirect(next);

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Регистрация" }]} />
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-black text-ink-900">Регистрация оптового клиента</h1>
        <p className="mt-2 text-sm text-ink-500">
          Работаем с юридическими лицами и ИП. После регистрации менеджер согласует ценовую группу и условия отгрузки.
        </p>
        <div className="card mt-4 p-5">
          <RegisterForm next={next} zones={getSettings().deliveryZones} />
        </div>
      </div>
    </div>
  );
}
