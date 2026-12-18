import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { DEMO_MODE } from "@/lib/demo";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-6">
      <ThemeToggle className="fixed top-4 right-4" />
      <Logo className="h-9 w-auto self-start text-foreground" />
      <h1 className="text-4xl font-semibold tracking-tight text-foreground">
        Seu extrato vira um retrato claro de para onde vai o seu dinheiro.
      </h1>
      <p className="text-lg text-muted">
        Importe o CSV do banco, deixe os gastos categorizados e acompanhe o orçamento do mês, com o cartão de
        crédito e as parcelas contados do jeito certo.
      </p>
      {DEMO_MODE ? (
        <div className="space-y-3">
          <DemoButton className="px-5 py-2.5" />
          <p className="text-sm text-muted">
            Uma cópia só sua, com seis meses de extratos fictícios de conta e cartão. Sem cadastro; apagada
            depois de 3 horas sem uso.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link
            href="/criar-conta"
            className="rounded-control bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            Criar conta grátis
          </Link>
          <Link
            href="/entrar"
            className="rounded-control border border-border-strong bg-surface px-5 py-2.5 text-sm font-medium text-foreground-soft hover:bg-surface-muted"
          >
            Entrar
          </Link>
        </div>
      )}
    </main>
  );
}
