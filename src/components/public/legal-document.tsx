import { PageHero } from "@/components/public/page-hero";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Tata letak dokumen hukum (kebijakan privasi, S&K): daftar isi lengket + isi bernomor. */
export function LegalDocument({
  title,
  description,
  updatedAt,
  sections,
}: {
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <PageHero
        eyebrow="Informasi Hukum"
        title={title}
        description={description}
        breadcrumbs={[{ label: title }]}
      >
        <p className="mt-6 text-sm text-slate">Terakhir diperbarui: {updatedAt}</p>
      </PageHero>
      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[16rem_1fr]">
          <nav aria-label="Daftar isi" className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow">Daftar isi</p>
            <ol className="mt-4 space-y-2 border-l border-line text-sm">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px block border-l border-transparent py-1 pl-4 text-slate transition-colors hover:border-gold-500 hover:text-navy-900"
                  >
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <article className="max-w-3xl">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-28 border-b border-line py-8 first:pt-0 last:border-0"
              >
                <h2 className="text-2xl text-navy-900">
                  <span className="mr-3 text-gold-700">{i + 1}.</span>
                  {s.title}
                </h2>
                <div className="legal-prose mt-4">{s.body}</div>
              </section>
            ))}
          </article>
        </div>
      </section>
    </>
  );
}
