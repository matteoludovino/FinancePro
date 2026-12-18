"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLogout, useMe } from "@/lib/session";

const NAV = [
  { href: "/painel", label: "Painel" },
  { href: "/lancamentos", label: "Lançamentos" },
  { href: "/importar", label: "Importar" },
  { href: "/cartoes", label: "Cartões" },
  { href: "/sugestoes", label: "Sugestões da IA" },
  { href: "/orcamento", label: "Orçamento" },
  { href: "/contas", label: "Contas" },
  { href: "/categorias", label: "Categorias" },
  { href: "/regras", label: "Regras" },
  { href: "/configuracoes", label: "Configurações" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();

  useEffect(() => {
    if (me.data === null) router.replace(`/entrar?next=${encodeURIComponent(pathname)}`);
  }, [me.data, pathname, router]);

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-border bg-surface md:sticky md:top-0 md:flex md:h-screen md:w-56 md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-4 p-4 md:block">
          <Link href="/painel" className="text-lg font-semibold text-primary">
            FinancePro
          </Link>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => logout.mutate()}
              className="text-sm text-muted hover:text-foreground"
            >
              Sair
            </button>
          </div>
        </div>
        <nav aria-label="Principal" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pb-0">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-control px-3 py-2 text-sm whitespace-nowrap ${
                  active
                    ? "bg-selected font-medium text-primary"
                    : "text-foreground-soft hover:bg-surface-muted"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto hidden border-t border-border p-4 md:block">
          {/* The page renders right away; who is signed in fills in when /auth/me answers. */}
          <p className="truncate text-sm font-medium text-foreground">{me.data?.name ?? "\u00a0"}</p>
          <p className="truncate text-xs text-muted">
            {me.data?.is_sandbox ? "Demonstração" : (me.data?.email ?? "\u00a0")}
          </p>
          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => logout.mutate()}
              className="text-sm text-muted hover:text-foreground"
            >
              Sair
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl">
          {me.data?.is_sandbox && (
            <p className="mb-4 rounded-control bg-selected px-3 py-2 text-sm text-foreground">
              Você está na demonstração: os dados são fictícios e somem depois de 3 horas sem uso. Para
              importar, use os arquivos de exemplo da tela Importar.
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
