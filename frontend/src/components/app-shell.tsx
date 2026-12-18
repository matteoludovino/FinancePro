"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CreditCard,
  Landmark,
  LayoutGrid,
  List,
  LogOut,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Target,
  Upload,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { pendingCount, SUGGESTIONS } from "@/lib/ai";
import { api } from "@/lib/api";
import { useLogout, useMe } from "@/lib/session";
import type { AiGroup } from "@/lib/types";

type NavItem = { href: string; label: string; icon: LucideIcon; ai?: boolean };

// Money first, then how it gets organized. Settings live in the top bar.
const NAV: NavItem[][] = [
  [
    { href: "/painel", label: "Painel", icon: LayoutGrid },
    { href: "/lancamentos", label: "Lançamentos", icon: List },
    { href: "/importar", label: "Importar", icon: Upload },
    { href: "/cartoes", label: "Cartões", icon: CreditCard },
    { href: "/orcamento", label: "Orçamento", icon: Target },
    { href: "/contas", label: "Contas", icon: Landmark },
  ],
  [
    { href: "/categorias", label: "Categorias", icon: Tag },
    { href: "/regras", label: "Regras", icon: SlidersHorizontal },
    { href: "/sugestoes", label: "Sugestões da IA", icon: Sparkles, ai: true },
  ],
];

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();
  const pending = useQuery({
    queryKey: SUGGESTIONS,
    queryFn: () => api.get<AiGroup[]>("/ai/suggestions"),
    select: pendingCount,
    enabled: !!me.data,
  });

  useEffect(() => {
    if (me.data === null) router.replace(`/entrar?next=${encodeURIComponent(pathname)}`);
  }, [me.data, pathname, router]);

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-border bg-surface md:sticky md:top-0 md:flex md:h-screen md:w-60 md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-4 px-4 pt-4 pb-2 md:px-5 md:pt-6 md:pb-6">
          <Link href="/painel" aria-label="FinancePro, painel" className="text-foreground">
            <Logo className="h-8 w-auto" />
          </Link>
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="text-sm text-muted hover:text-foreground md:hidden"
          >
            Sair
          </button>
        </div>
        <nav
          aria-label="Principal"
          className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:px-3 md:pb-0"
        >
          {NAV.map((group, index) => (
            <div key={index} className="contents md:block md:space-y-1">
              {index > 0 && <hr className="mx-3 my-3 hidden border-border md:block" />}
              {group.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isActive(pathname, item.href)}
                  count={item.ai ? pending.data : undefined}
                />
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto hidden items-center gap-3 border-t border-border p-4 md:flex">
          <UserRound className="size-5 shrink-0 text-muted" aria-hidden />
          {/* The page renders right away; who is signed in fills in when /auth/me answers. */}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{me.data?.name ?? "\u00a0"}</p>
            <p className="truncate text-xs text-muted">
              {me.data?.is_sandbox ? "Demonstração" : (me.data?.email ?? "\u00a0")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout.mutate()}
            aria-label="Sair"
            title="Sair"
            className="inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-foreground"
          >
            <LogOut className="size-[18px]" aria-hidden />
          </button>
        </div>
      </aside>
      <main className="flex-1 px-4 pt-3 pb-8 md:px-8 md:pt-5">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
            {me.data?.is_sandbox ? <DemoIndicator /> : <span />}
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <Link
                href="/configuracoes"
                aria-label="Configurações"
                title="Configurações"
                aria-current={isActive(pathname, "/configuracoes") ? "page" : undefined}
                className="inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-foreground aria-[current=page]:bg-selected aria-[current=page]:text-primary"
              >
                <Settings className="size-[18px]" aria-hidden />
              </Link>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

function NavLink({ item, active, count }: { item: NavItem; active: boolean; count?: number }) {
  const Icon = item.icon;
  const ref = useRef<HTMLAnchorElement>(null);
  // On phones the menu is a horizontal strip: bring the current page into view. "nearest" leaves the
  // desktop sidebar, where every item is already visible, alone.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active, count]); // again when the counter arrives and widens the link
  return (
    <Link
      ref={ref}
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center gap-3 rounded-control px-3 py-2 text-sm whitespace-nowrap transition-colors duration-150 ${
        active ? "bg-selected font-medium text-primary" : "text-foreground-soft hover:bg-surface-muted"
      }`}
    >
      <Icon className={`size-[18px] shrink-0 ${item.ai && !active ? "text-ai" : ""}`} aria-hidden />
      <span className="flex-1">{item.label}</span>
      {/* relative on the link: the sr-only text is absolutely positioned and would otherwise escape the
          scrolling menu on phones, widening the whole page. */}
      {!!count && (
        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
          {count}
          <span className="sr-only"> para revisar</span>
        </span>
      )}
    </Link>
  );
}

/** A quiet "demo mode" chip; the details open on demand instead of a banner on every page. */
function DemoIndicator() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent ? event.key === "Escape" : !ref.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="demo-details"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm text-foreground-soft transition-colors duration-150 hover:bg-surface-muted"
      >
        <span className="size-2 rounded-full bg-inflow" aria-hidden />
        Modo demonstração
      </button>
      {open && (
        <div
          id="demo-details"
          className="absolute top-full left-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-surface p-4 text-sm text-foreground-soft shadow-lg"
        >
          Os dados são fictícios e somem depois de 3 horas sem uso. Para importar, use os arquivos de exemplo
          da tela{" "}
          <Link
            href="/importar"
            className="font-medium text-primary hover:underline"
            onClick={() => setOpen(false)}
          >
            Importar
          </Link>
          .
        </div>
      )}
    </div>
  );
}
