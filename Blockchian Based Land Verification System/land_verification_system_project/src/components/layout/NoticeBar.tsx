export default function NoticeBar() {
  return (
    <div className="border-b border-[rgba(13,45,79,0.10)] bg-[linear-gradient(90deg,rgba(201,168,109,0.18),rgba(255,255,255,0.92))]">
      <div className="mx-auto max-w-7xl px-4 py-2 text-center sm:px-6 lg:px-8">
        <p className="text-sm font-medium text-[var(--gov-navy)]">
          Official portal notice: Please verify all land documents before submission.
        </p>
      </div>
    </div>
  );
}