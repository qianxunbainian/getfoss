"use client";
import { useActionState } from "react";
import { login } from "@/app/(admin)/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="adm-form">
      <label htmlFor="usr">管理员账号</label>
      <input id="usr" name="user" type="text" autoComplete="username" placeholder="邮箱或用户名" autoFocus required />
      <label htmlFor="pw">密码</label>
      <input id="pw" name="password" type="password" autoComplete="current-password" required />
      {state?.error && <p className="check-msg bad" role="alert">{state.error}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "登录中…" : "登录"}</button>
    </form>
  );
}
