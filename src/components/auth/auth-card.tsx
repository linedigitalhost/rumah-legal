export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-line bg-white p-6 shadow-sm sm:p-8">
      <h1 className="heading-section text-2xl text-navy-900">{title}</h1>
      {intro && <p className="mt-2 text-sm text-slate">{intro}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}
