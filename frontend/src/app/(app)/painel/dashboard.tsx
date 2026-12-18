"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Tag,
  Upload,
} from "lucide-react";
import { BudgetMeter, CategoryBars, CommitmentBars, FlowChart, StatTile } from "@/components/charts";
import { Card, Loading, PageHeader } from "@/components/ui";
import { pendingCount, SUGGESTIONS } from "@/lib/ai";
import { api } from "@/lib/api";
import { categoryLabel, useCategories } from "@/lib/categories";
import { fromFirstActivity, savedShare } from "@/lib/dashboard";
import { addMonths, currentMonth, monthLabel } from "@/lib/dates";
import { uncategorizedLink } from "@/lib/filters";
import { formatCents } from "@/lib/money";
import { useMe } from "@/lib/session";
import type {
  Account,
  AiGroup,
  BudgetStatus,
  CategoryTotal,
  Commitment,
  FlowMonth,
  MerchantTotal,
  Overview,
} from "@/lib/types";

function useReport<T>(path: string, month: string) {
  return useQuery({
    queryKey: ["reports", path, month],
    queryFn: () => api.get<T>(`${path}?month=${month}`),
  });
}

export function Dashboard() {
  const me = useMe();
  const [month, setMonth] = useState(currentMonth);
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: () => api.get<Account[]>("/accounts") });
  const overview = useReport<Overview>("/reports/overview", month);
  const flow = useQuery({
    queryKey: ["reports", "flow", month],
    queryFn: () => api.get<FlowMonth[]>(`/reports/flow?until=${month}&count=12`),
  });
  const categories = useReport<CategoryTotal[]>("/reports/categories", month);
  const merchants = useReport<MerchantTotal[]>("/reports/merchants", month);
  const budgets = useReport<BudgetStatus[]>("/budgets", month);
  const commitments = useQuery({
    queryKey: ["reports", "commitments"],
    queryFn: () => api.get<Commitment[]>("/reports/commitments?count=6"),
  });
  // Same query as the menu's counter: accepting a suggestion anywhere updates both.
  const aiPending = useQuery({
    queryKey: SUGGESTIONS,
    queryFn: () => api.get<AiGroup[]>("/ai/suggestions"),
    select: pendingCount,
  });
  const allCategories = useCategories();

  const months = flow.data ? fromFirstActivity(flow.data) : undefined;
  if (accounts.data?.length === 0 || months?.length === 0)
    return <FirstSteps name={me.data?.name} hasAccounts={!!accounts.data?.length} />;

  const o = overview.data;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight text-foreground">Visão geral</h1>
        <div className="flex flex-wrap items-center gap-3">
          <MonthPicker month={month} onChange={setMonth} />
          <Link
            href="/importar"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
          >
            <Upload className="size-[18px]" aria-hidden />
            Importar extrato
          </Link>
        </div>
      </div>

      {!o ? (
        <Loading />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1.9fr_1fr_1fr]">
          <BalanceCard income={o.income_cents} expense={o.expense_cents} />
          <StatTile
            label="Entradas"
            value={o.income_cents}
            previous={o.previous_income_cents}
            goodWhen="up"
            icon={<ArrowDownRight className="size-6 text-inflow" aria-hidden />}
          />
          <StatTile
            label="Saídas"
            value={o.expense_cents}
            previous={o.previous_expense_cents}
            goodWhen="down"
            icon={<ArrowUpRight className="size-6 text-outflow" aria-hidden />}
          />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-foreground">Entradas e saídas</h2>
          {months ? <FlowChart data={months} /> : <Loading />}
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-foreground">Parcelas a vencer</h2>
          {commitments.data ? <CommitmentBars data={commitments.data} /> : <Loading />}
        </Card>
      </div>

      {/* Waits for the month's overview: the AI count is shared with the menu and may already be cached
          when this hydrates, which would not match the server's HTML. */}
      {o && <ToReview month={month} uncategorized={o.uncategorized} aiPending={aiPending.data ?? 0} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-foreground">Gastos por categoria</h2>
          {categories.data?.length ? (
            <CategoryBars data={categories.data} />
          ) : (
            <p className="text-sm text-muted">Nenhum gasto neste mês.</p>
          )}
        </Card>
        <Card>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-foreground">Orçamento</h2>
            <Link href="/orcamento" className="text-sm font-medium text-primary hover:underline">
              Definir limites
            </Link>
          </div>
          {budgets.data?.length ? (
            <ul className="space-y-4">
              {budgets.data.map((budget) => (
                <li key={budget.category_id}>
                  <BudgetMeter
                    budget={budget}
                    name={categoryLabel(allCategories.data ?? [], budget.category_id)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              Nenhum limite definido. Comece pelas categorias em que você mais gasta.
            </p>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-foreground">Onde mais saiu dinheiro</h2>
        <ol className="divide-y divide-border-soft text-sm">
          {merchants.data?.map((m) => (
            <li key={m.merchant} className="flex items-baseline justify-between gap-3 py-2">
              <span className="truncate text-foreground-soft">
                {m.merchant} <span className="text-xs text-subtle">· {m.count}×</span>
              </span>
              <span className="font-medium">{formatCents(m.total_cents)}</span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}

function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const step = "inline-flex size-10 items-center justify-center text-muted hover:text-foreground";
  return (
    <div className="flex items-center rounded-control border border-border-strong bg-surface">
      <button
        type="button"
        aria-label="Mês anterior"
        className={step}
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft className="size-[18px]" aria-hidden />
      </button>
      <span className="min-w-36 text-center text-sm font-semibold first-letter:uppercase" aria-live="polite">
        {monthLabel(month)}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        className={step}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight className="size-[18px]" aria-hidden />
      </button>
    </div>
  );
}

/** The month's balance, the main figure, on the brand's banknote-engraving lines. */
function BalanceCard({ income, expense }: { income: number; expense: number }) {
  const saved = savedShare(income, expense);
  return (
    <div className="relative overflow-hidden rounded-card bg-balance p-6 text-balance-foreground md:col-span-2 lg:col-span-1">
      <div
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-3/5 bg-[url(/linhas.svg)] bg-contain bg-right bg-no-repeat [mask-image:linear-gradient(to_right,transparent,black_40%)] sm:block"
        aria-hidden
      />
      <div className="relative">
        <p className="text-lg font-semibold">Saldo do mês</p>
        <p className="mt-2 text-[40px] leading-tight font-bold tracking-tight">
          {formatCents(income - expense)}
        </p>
        {/* Without income there is nothing to measure savings against: the line is left out. */}
        {saved !== null && (
          <p className="mt-2 text-sm font-medium text-balance-muted">
            {saved >= 0 ? `Guardou ${saved}% da renda` : `Gastou ${-saved}% a mais que a renda`}
          </p>
        )}
      </div>
    </div>
  );
}

/** What needs a decision: AI suggestions (violet, the AI's color) and transactions without a category. */
function ToReview({
  month,
  uncategorized,
  aiPending,
}: {
  month: string;
  uncategorized: number;
  aiPending: number;
}) {
  if (!uncategorized && !aiPending) return null;
  const rows = [
    aiPending > 0 && {
      icon: <Sparkles className="size-5 text-ai" aria-hidden />,
      text: `${aiPending} ${aiPending === 1 ? "sugestão" : "sugestões"} de categoria da IA`,
      href: "/sugestoes",
    },
    uncategorized > 0 && {
      icon: <Tag className="size-5 text-muted" aria-hidden />,
      text: `${uncategorized} ${uncategorized === 1 ? "lançamento" : "lançamentos"} sem categoria em ${monthLabel(month)}`,
      href: uncategorizedLink(month),
    },
  ].filter((row) => !!row);
  return (
    <Card className="mt-6">
      <h2 className="mb-2 text-lg font-semibold text-foreground">Para revisar</h2>
      <ul className="divide-y divide-border-soft">
        {rows.map((row) => (
          <li key={row.href} className="flex items-center gap-3 py-3 text-sm">
            {row.icon}
            <span className="flex-1 text-foreground-soft">{row.text}</span>
            <Link
              href={row.href}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              Revisar
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function FirstSteps({ name, hasAccounts }: { name?: string; hasAccounts: boolean }) {
  return (
    <>
      <PageHeader title={`Olá, ${name ?? ""}`} description="Vamos organizar as suas finanças." />
      <Card className="space-y-3">
        <h2 className="font-medium text-foreground">Primeiros passos</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-foreground-soft">
          <li className={hasAccounts ? "text-subtle line-through" : undefined}>
            <Link href="/contas" className="text-primary hover:underline">
              Cadastre suas contas
            </Link>{" "}
            — a conta corrente, o cartão de crédito e onde mais o seu dinheiro estiver.
          </li>
          <li>
            <Link href="/importar" className="text-primary hover:underline">
              Importe o extrato
            </Link>{" "}
            CSV que o seu banco exporta (ou um dos exemplos).
          </li>
          <li>Confira as categorias e defina o orçamento do mês. O painel aparece aqui.</li>
        </ol>
      </Card>
    </>
  );
}
