import { Building2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header className="border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="rounded-2xl bg-[var(--gov-navy)] p-3 text-white shadow-sm">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--gov-muted)]">
              TrueLand Portal
            </p>
            <h1 className="gov-title text-xl font-bold tracking-tight text-[var(--gov-navy)]">
              Land Verification Portal
            </h1>
          </div>
        </Link>

        <div className="hidden text-right sm:block">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--gov-muted)]">
            Secure • Transparent • Digital
          </p>
          <p className="text-sm text-slate-600">
            Blockchain-backed land record system
          </p>
        </div>
      </div>
    </header>
  );
}