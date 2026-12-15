"use client";
import { useActionState } from "react";
import { runIngest } from "@/app/(admin)/admin/actions";

export function IngestButton() {
  const [state, action, pending] = useActionState(runIngest, undefined);
  return (
    <form action={action}>
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "启动中…" : "立即抓取"}</button>
      {state?.message && <p className={"check-msg " + (state.ok ? "ok" : "bad")}>{state.message}</p>}
    </form>
  );
}
