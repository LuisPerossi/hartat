import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr/ArrowSquareOut";

const TRIPADVISOR_URL =
  "https://www.tripadvisor.com.br/Attraction_Review-g675037-d29011892-Reviews-Espaco_Hartat_Acervo_Indigena-Caraguatatuba_State_of_Sao_Paulo.html";

export function TripAdvisorCard() {
  return (
    <a
      href={TRIPADVISOR_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col justify-between gap-5 rounded-3xl border border-primary/30 bg-[#F4E1CD] p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:gap-6 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        {/* Mobile: seal + heading side-by-side; Desktop: seal on left */}
        <div className="flex items-center gap-4 sm:contents">
          <img
            src="/images/tripadvisor-travellers-choice-2026.png"
            alt="Selo Tripadvisor Travellers' Choice 2026"
            width={80}
            height={100}
            loading="lazy"
            className="h-16 w-auto shrink-0 object-contain drop-shadow-sm sm:h-24"
          />

          <div className="min-w-0 sm:hidden">
            <span className="inline-flex items-center rounded-full bg-[#00AA6C]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#007A4D]">
              Travellers&apos; Choice • Top 10%
            </span>
            <h3 className="mt-1.5 font-serif text-lg font-bold leading-snug text-ink">
              Reconhecido pelos visitantes no TripAdvisor
            </h3>
          </div>
        </div>

        <div className="min-w-0">
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            <span className="inline-flex items-center rounded-full bg-[#00AA6C]/15 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#007A4D]">
              Tripadvisor • Travellers&apos; Choice • Top 10%
            </span>
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-1"
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <span
                  key={i}
                  className="h-2.5 w-2.5 rounded-full bg-[#00AA6C]"
                />
              ))}
            </span>
          </div>

          <h3 className="mt-2 hidden font-serif text-2xl font-bold text-ink sm:block">
            Reconhecido pelos visitantes no TripAdvisor
          </h3>
          <p className="text-sm leading-relaxed text-secondary sm:mt-1 sm:text-base">
            Confira as avaliações de quem já visitou o Espaço Hartãt em
            Caraguatatuba.
          </p>
        </div>
      </div>

      {/* Mobile footer bar: Tripadvisor bubbles left, CTA right; Desktop: CTA on right */}
      <div className="flex items-center justify-between border-t border-primary/20 pt-4 sm:border-t-0 sm:pt-0">
        <span
          aria-hidden="true"
          className="inline-flex items-center gap-1 sm:hidden"
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full bg-[#00AA6C]"
            />
          ))}
        </span>

        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm font-medium text-white transition-colors group-hover:bg-ink sm:text-base">
          <span>Ver avaliações</span>
          <ArrowSquareOutIcon size={18} weight="bold" aria-hidden="true" />
        </span>
      </div>
    </a>
  );
}
