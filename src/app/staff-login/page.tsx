import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { Breadcrumbs } from "@/components/ui";
import { currentStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Вход для сотрудников", robots: { index: false } };

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/admin");

  return (
    <div className="container-page py-2 pb-10">
      <Breadcrumbs items={[{ label: "Вход для сотрудников" }]} />
      <div className="mx-auto max-w-md">
        <h1 className="text-2xl font-black text-ink-900">Вход для сотрудников</h1>
        <div className="card mt-4 p-5">
          <LoginForm staff />
        </div>
      </div>
    </div>
  );
}
