import { LoginForm } from "@/components/admin/LoginForm";
import { adminEnabled } from "@/lib/admin/auth";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="adm-login">
      <section className="card pad">
        <h1 className="h2">{SITE.name} 管理后台</h1>
        {adminEnabled() ? <LoginForm /> : (
          <p className="check-msg bad">管理后台未启用。请在服务器环境变量中设置 <code>ADMIN_PASSWORD</code> 和一个随机的 <code>ADMIN_SESSION_SECRET</code>（32 位以上，例如 <code>openssl rand -hex 32</code>），然后刷新页面。</p>
        )}
      </section>
    </main>
  );
}
