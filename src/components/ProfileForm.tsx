"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/app/actions/account";
import { Alert } from "./ui";
import type { Customer } from "@/lib/types";

const initial: ProfileState = {};

export function ProfileForm({ customer }: { customer: Customer }) {
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="space-y-3">
      {state.error && <Alert kind="error">{state.error}</Alert>}
      {state.ok && <Alert kind="success">Данные сохранены</Alert>}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="companyName">Компания</label>
          <input id="companyName" name="companyName" className="input" defaultValue={customer.companyName} />
        </div>
        <div>
          <label className="label" htmlFor="legalForm">Форма</label>
          <input id="legalForm" name="legalForm" className="input" defaultValue={customer.legalForm} />
        </div>
        <div>
          <label className="label" htmlFor="inn">ИНН</label>
          <input id="inn" name="inn" className="input" defaultValue={customer.inn} />
        </div>
        <div>
          <label className="label" htmlFor="kpp">КПП</label>
          <input id="kpp" name="kpp" className="input" defaultValue={customer.kpp} />
        </div>
        <div>
          <label className="label" htmlFor="contactName">Контактное лицо</label>
          <input id="contactName" name="contactName" className="input" defaultValue={customer.contactName} />
        </div>
        <div>
          <label className="label" htmlFor="phone">Телефон</label>
          <input id="phone" name="phone" className="input" defaultValue={customer.phone} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="legalAddress">Юридический адрес</label>
        <input id="legalAddress" name="legalAddress" className="input" defaultValue={customer.legalAddress} />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
        {pending ? "Сохраняем…" : "Сохранить"}
      </button>
    </form>
  );
}
