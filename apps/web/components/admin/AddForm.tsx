"use client";
import { useActionState } from "react";
import { addApp } from "@/app/(admin)/admin/actions";

export function AddForm() {
  const [state, action, pending] = useActionState(addApp, undefined);
  return (
    <>
      <form action={action} className="check-form">
        <input name="repo" placeholder="owner/repository，或 github.com 链接" aria-label="GitHub 仓库" autoComplete="off" spellCheck={false} required />
        <button type="submit" disabled={pending}>{pending ? "添加中…" : "添加应用"}</button>
      </form>
      {state?.error && <p className="check-msg bad">{state.error}</p>}
      {state?.ok && <p className="check-msg ok">{state.ok}</p>}
    </>
  );
}
