"use client";

import { useActionState, useState } from "react";
import { importPrices, type ImportState } from "@/app/actions/admin";
import { Alert } from "../ui";

const initial: ImportState = {};

export function ImportForm() {
  const [state, action, pending] = useActionState(importPrices, initial);
  const [csv, setCsv] = useState("");

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setCsv(await file.text());
  };

  return (
    <form action={action} className="space-y-3">
      {state.error && <Alert kind="error">{state.error}</Alert>}
      {state.message && <Alert kind="success">{state.message}</Alert>}

      <div>
        <label className="label" htmlFor="file">Файл прайса (CSV / TXT)</label>
        <input
          id="file"
          type="file"
          accept=".csv,.txt,text/csv"
          onChange={(e) => readFile(e.target.files?.[0])}
          className="input"
        />
      </div>

      <div>
        <label className="label" htmlFor="csv">Содержимое прайса</label>
        <textarea
          id="csv"
          name="csv"
          rows={12}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder={"П10001;12.40;in;1000\nП10002;8,90;low"}
          className="input font-mono text-xs"
        />
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
        {pending ? "Импортируем…" : "Загрузить прайс"}
      </button>
    </form>
  );
}
