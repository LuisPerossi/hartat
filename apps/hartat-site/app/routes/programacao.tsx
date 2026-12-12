import { useEffect, useMemo, useRef, useState } from "react";
import { data } from "react-router";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import type { Event } from "@hartat/types/events";
import type { Route } from "./+types/programacao";
import { cloudflareContext } from "@/lib/cloudflare.server";
import { createApiClient } from "@/lib/api";
import {
  eventOccursOnDate,
  formatDateKeyShort,
  getEventVisualStatus,
  isEventActiveOrUpcoming,
  isoToDateKey,
  parseDateKey,
} from "@/lib/events";
import { EventCalendar } from "@/components/events/EventCalendar";
import { EventCard } from "@/components/events/EventCard";

type AgendaFilter = "active" | "ongoing" | "all";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Programação — Espaço Hartãt" },
    {
      name: "description",
      content:
        "Confira as exposições, eventos regulares e a agenda do Espaço Hartãt em Caraguatatuba.",
    },
    { tagName: "link", rel: "canonical", href: "https://hartat.com.br/programacao" },
    { property: "og:title", content: "Programação — Espaço Hartãt" },
    { property: "og:url", content: "https://hartat.com.br/programacao" },
    {
      property: "og:description",
      content:
        "Exposições, eventos regulares e agenda do Espaço Hartãt.",
    },
  ];
}

const MAX_EVENT_PAGES = 10;

async function fetchAllEventsByType(
  api: ReturnType<typeof createApiClient>,
  type: "regular" | "special",
): Promise<Event[]> {
  const firstRes = await api.getEvents(
    new URLSearchParams({
      type,
      page: "1",
      limit: "100",
      sort: "dateStart",
      order: "desc",
    }),
  );

  const firstEvents = firstRes.data?.events ?? [];
  const totalPages = Math.min(
    firstRes.data?.pagination?.totalPages ?? 1,
    MAX_EVENT_PAGES,
  );

  if (totalPages <= 1) {
    return firstEvents.reverse();
  }

  const remainingPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
  const restResponses = await Promise.all(
    remainingPages.map((page) =>
      api.getEvents(
        new URLSearchParams({
          type,
          page: String(page),
          limit: "100",
          sort: "dateStart",
          order: "desc",
        }),
      ),
    ),
  );

  const all = [...firstEvents];
  for (const res of restResponses) {
    all.push(...(res.data?.events ?? []));
  }

  return all.sort(
    (a, b) => new Date(a.dateStart).getTime() - new Date(b.dateStart).getTime(),
  );
}

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const api = createApiClient(env.API_URL, env.API);
  const mediaUrl = env.MEDIA_URL;
  const todayKey = isoToDateKey(new Date().toISOString());

  let regularEvents: Event[] = [];
  let agendaEvents: Event[] = [];
  let degraded = false;

  try {
    const [regular, agenda] = await Promise.all([
      fetchAllEventsByType(api, "regular"),
      fetchAllEventsByType(api, "special"),
    ]);

    regularEvents = regular;
    agendaEvents = agenda;
  } catch (error) {
    degraded = true;
    console.error("Failed to fetch events:", error);
  }

  if (degraded) {
    return data(
      { regularEvents, agendaEvents, todayKey, mediaUrl },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return { regularEvents, agendaEvents, todayKey, mediaUrl };
}

export default function Programacao({ loaderData }: Route.ComponentProps) {
  const { regularEvents, agendaEvents, todayKey, mediaUrl } = loaderData;
  const initial = parseDateKey(todayKey);

  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [agendaFilter, setAgendaFilter] = useState<AgendaFilter>("active");
  const [calendarOpen, setCalendarOpen] = useState(false);

  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!calendarOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setCalendarOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setCalendarOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [calendarOpen]);

  const visibleRegular = useMemo(() => {
    if (selectedDate) {
      return regularEvents.filter((ev) => eventOccursOnDate(ev, selectedDate));
    }
    return regularEvents.filter((ev) => isEventActiveOrUpcoming(ev, todayKey));
  }, [regularEvents, selectedDate, todayKey]);

  const visibleAgenda = useMemo(() => {
    if (selectedDate) {
      return agendaEvents.filter((ev) => eventOccursOnDate(ev, selectedDate));
    }
    if (agendaFilter === "ongoing") {
      return agendaEvents.filter(
        (ev) => getEventVisualStatus(ev, todayKey) === "ongoing",
      );
    }
    if (agendaFilter === "all") {
      return [...agendaEvents].sort(
        (a, b) =>
          new Date(b.dateStart).getTime() - new Date(a.dateStart).getTime(),
      );
    }
    return agendaEvents.filter((ev) => isEventActiveOrUpcoming(ev, todayKey));
  }, [agendaEvents, selectedDate, agendaFilter, todayKey]);

  const handleSelectDate = (dateKey: string | null) => {
    setSelectedDate(dateKey);
    setCalendarOpen(false);
  };

  const handleJumpToday = () => {
    const t = parseDateKey(todayKey);
    setViewYear(t.year);
    setViewMonth(t.month);
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10 lg:py-12">
      {/* Page Header + Calendar Popover Trigger */}
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-bold text-ink lg:text-4xl">
          Programação
        </h1>

        <div ref={popoverRef} className="flex items-center gap-2 sm:relative">
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              aria-label="Limpar filtro de data"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink"
            >
              <XIcon size={13} weight="bold" aria-hidden="true" />
              <span>Limpar data</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCalendarOpen((prev) => !prev)}
            aria-expanded={calendarOpen}
            className={[
              "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-xs transition-colors",
              selectedDate || calendarOpen
                ? "border-secondary bg-secondary text-white"
                : "border-[#E2CBB0] bg-[#FAF0E4] text-ink hover:bg-[#F2E2CE]",
            ].join(" ")}
          >
            <CalendarBlankIcon size={18} weight="bold" aria-hidden="true" />
            <span>
              {selectedDate
                ? formatDateKeyShort(selectedDate)
                : "Filtrar por data"}
            </span>
          </button>

          {calendarOpen && (
            <div className="absolute top-full left-0 right-0 z-30 mx-auto mt-2 w-full max-w-85 sm:left-auto sm:right-0 sm:mx-0 sm:w-85">
              <EventCalendar
                viewYear={viewYear}
                viewMonth={viewMonth}
                selectedDate={selectedDate}
                todayKey={todayKey}
                regularEvents={regularEvents}
                agendaEvents={agendaEvents}
                onChangeMonth={(y, m) => {
                  setViewYear(y);
                  setViewMonth(m);
                }}
                onSelectDate={handleSelectDate}
                onJumpToday={handleJumpToday}
              />
            </div>
          )}
        </div>
      </div>

      {/* Pinned Regular Events ("Em Cartaz") */}
      {(visibleRegular.length > 0 || selectedDate) && (
        <section aria-labelledby="heading-regulares" className="mt-10">
          <h2
            id="heading-regulares"
            className="font-serif text-2xl font-bold text-ink lg:text-3xl"
          >
            Eventos Regulares
          </h2>

          <div className="mt-5 space-y-6">
            {visibleRegular.length > 0 ? (
              visibleRegular.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  mediaUrl={mediaUrl}
                  todayKey={todayKey}
                  variant="featured"
                />
              ))
            ) : (
              <p className="rounded-2xl border border-primary/20 bg-[#F4E1CD]/50 px-6 py-8 text-sm text-secondary">
                Nenhum evento regular em{" "}
                {selectedDate ? formatDateKeyShort(selectedDate) : "destaque"}.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Daily Events Agenda */}
      <section aria-labelledby="heading-agenda" className="mt-12 lg:mt-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2
            id="heading-agenda"
            className="font-serif text-2xl font-bold text-ink lg:text-3xl"
          >
            Agenda
          </h2>

          {!selectedDate && (
            <div
              role="tablist"
              aria-label="Filtrar agenda"
              className="flex items-center gap-2"
            >
              {(
                [
                  { id: "active", label: "Próximos" },
                  { id: "ongoing", label: "Em andamento" },
                  { id: "all", label: "Todos" },
                ] as const
              ).map((tab) => {
                const isActive = agendaFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setAgendaFilter(tab.id)}
                    className={[
                      "cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                      isActive
                        ? "border-secondary bg-secondary text-white shadow-xs"
                        : "border-[#E2CBB0] bg-[#FAF0E4] text-ink hover:bg-[#F2E2CE]",
                    ].join(" ")}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-6 space-y-4">
          {visibleAgenda.length > 0 ? (
            visibleAgenda.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                mediaUrl={mediaUrl}
                todayKey={todayKey}
                variant="agenda"
              />
            ))
          ) : (
            <div className="rounded-3xl border border-primary/20 bg-[#F4E1CD]/60 px-6 py-12 text-center">
              <p className="font-serif text-lg font-bold text-ink">
                {selectedDate
                  ? `Nenhum evento na agenda em ${formatDateKeyShort(selectedDate)}`
                  : "Nenhum evento encontrado neste filtro"}
              </p>
              <p className="mt-1 text-sm text-secondary">
                {selectedDate
                  ? "Você pode limpar a data para voltar à programação geral."
                  : "Em breve divulgaremos novas atividades do Espaço Hartãt."}
              </p>
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="mt-4 cursor-pointer rounded-full bg-secondary px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-ink"
                >
                  Ver próximos eventos
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
