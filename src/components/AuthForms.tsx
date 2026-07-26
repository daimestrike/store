"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginCustomer, loginStaff, registerCustomer, type FormState } from "@/app/actions/auth";
import { Alert } from "./ui";

const initial: FormState = {};

export function LoginForm({ next, staff = false }: { next?: string; staff?: boolean }) {
  const [state, action, pending] = useActionState(staff ? loginStaff : loginCustomer, initial);
  return (
    <form action={action} className="space-y-3">
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <Alert kind="error">{state.error}</Alert>}
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required className="input" autoComplete="username" />
      </div>
      <div>
        <label className="label" htmlFor="password">Пароль</label>
        <input
          id="password"
          name="password"
          type="password"
          required={!staff}
          className="input"
          autoComplete="current-password"
        />
        {staff && (
          <p className="mt-1 text-xs text-ink-500">
            Для адресов из белого списка пароль можно не вводить.
          </p>
        )}
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
        {pending ? "Входим…" : "Войти"}
      </button>
      {!staff && (
        <p className="text-center text-sm text-ink-500">
          Нет аккаунта?{" "}
          <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="link font-semibold">
            Зарегистрироваться
          </Link>
        </p>
      )}
    </form>
  );
}

export function RegisterForm({
  next,
  zones,
}: {
  next?: string;
  zones: Array<{ code: string; title: string }>;
}) {
  const [state, action, pending] = useActionState(registerCustomer, initial);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <Alert kind="error">{state.error}</Alert>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="email">E-mail *</label>
          <input id="email" name="email" type="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Пароль *</label>
          <input id="password" name="password" type="password" required minLength={6} className="input" />
        </div>
      </div>

      <div className="border-t border-[#eef1f5] pt-3">
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Реквизиты</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="companyName">Название компании *</label>
            <input id="companyName" name="companyName" required className="input" placeholder="ООО «Ромашка»" />
          </div>
          <div>
            <label className="label" htmlFor="legalForm">Форма *</label>
            <select id="legalForm" name="legalForm" className="input" defaultValue="ООО">
              <option>ООО</option>
              <option>ИП</option>
              <option>АО</option>
              <option>Самозанятый</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="inn">ИНН *</label>
            <input id="inn" name="inn" required className="input" inputMode="numeric" placeholder="7701234567" />
          </div>
          <div>
            <label className="label" htmlFor="kpp">КПП</label>
            <input id="kpp" name="kpp" className="input" inputMode="numeric" />
          </div>
        </div>
        <div className="mt-3">
          <label className="label" htmlFor="legalAddress">Юридический адрес *</label>
          <input id="legalAddress" name="legalAddress" required className="input" />
        </div>
      </div>

      <div className="border-t border-[#eef1f5] pt-3">
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Контакты и доставка</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="contactName">Контактное лицо *</label>
            <input id="contactName" name="contactName" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Телефон *</label>
            <input id="phone" name="phone" required className="input" placeholder="+7 900 000-00-00" />
          </div>
          <div>
            <label className="label" htmlFor="city">Город *</label>
            <input id="city" name="city" required className="input"  />
          </div>
          <div>
            <label className="label" htmlFor="zone">Зона доставки *</label>
            <select id="zone" name="zone" className="input" defaultValue="city">
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.title}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3">
          <label className="label" htmlFor="street">Адрес доставки *</label>
          <input id="street" name="street" required className="input" />
        </div>
      </div>

      <label className="flex items-start gap-2 text-xs text-ink-500">
        <input type="checkbox" required className="mt-0.5 h-4 w-4 shrink-0 accent-[#0f5fbd]" />
        <span>
          Согласен на обработку персональных данных в соответствии с 152-ФЗ и{" "}
          <Link href="/pages/politika-konfidencialnosti" className="link" target="_blank">
            политикой обработки данных
          </Link>
          .
        </span>
      </label>

      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
        {pending ? "Регистрируем…" : "Зарегистрироваться"}
      </button>
    </form>
  );
}
