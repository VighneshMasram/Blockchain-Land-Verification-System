export default function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white/95">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-600">
            © 2026 TrueLand Portal. All rights reserved.
          </p>
          <p className="text-sm text-slate-500">
            Blockchain-backed records • Secure document verification
          </p>
        </div>
      </div>
    </footer>
  );
}