import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <ThemeToggle className="absolute top-4 right-4" />
      <Link href="/" aria-label="FinancePro, página inicial" className="text-foreground">
        <Logo className="h-9 w-auto" />
      </Link>
      <div className="w-full max-w-sm rounded-card border border-border bg-surface p-6 shadow-xs">
        {children}
      </div>
    </main>
  );
}
