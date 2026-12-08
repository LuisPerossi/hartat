import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

const START_DELAY_MS = 1000;

export function Footer() {
  const { pathname } = useLocation();
  const creditRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(false);
    const el = creditRef.current;
    if (!el) return;

    let delayTimer: ReturnType<typeof setTimeout> | null = null;
    let triggered = false;

    const isInViewport = () => {
      const rect = el.getBoundingClientRect();
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
      return (
        rect.height > 0 && rect.top >= 0 && rect.top <= viewportHeight - 10
      );
    };

    const clearTimer = () => {
      if (delayTimer) {
        clearTimeout(delayTimer);
        delayTimer = null;
      }
    };

    const scheduleReveal = () => {
      if (triggered) return;
      clearTimer();
      delayTimer = setTimeout(() => {
        delayTimer = null;
        if (isInViewport()) {
          triggered = true;
          setIsVisible(true);
          observer.disconnect();
          window.removeEventListener("scroll", handleScroll);
          window.removeEventListener("resize", handleScroll);
        }
      }, START_DELAY_MS);
    };

    const handleScroll = () => {
      if (triggered) return;
      if (isInViewport()) {
        scheduleReveal();
      } else {
        clearTimer();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.some((entry) => entry.isIntersecting);
        if ((intersecting || isInViewport()) && !triggered) {
          scheduleReveal();
        } else {
          clearTimer();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      clearTimer();
    };
  }, [pathname]);

  const handleReveal = () => {
    if (!isVisible) {
      setIsVisible(true);
    }
  };

  return (
    <footer className="w-full bg-secondary text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-8 px-6 pt-12 pb-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-10 lg:pt-14 lg:pb-10">
        {/* Logos */}
        <div className="flex flex-col items-center gap-5 lg:flex-row lg:gap-7 shrink-0">
          <img
            src="/logos/Hartat.svg"
            alt="Logomarca do Espaço Hartãt"
            className="h-24 w-auto lg:h-20"
          />
          <img
            src="/logos/CarloCury.svg"
            alt="Logomarca Carlo Cury Cerâmica"
            className="h-28 w-auto lg:h-20"
          />
        </div>

        {/* Info columns */}
        <div className="grid w-full max-w-sm grid-cols-1 gap-6 text-sm leading-relaxed lg:max-w-none lg:flex-1 lg:grid-cols-3 lg:gap-7">
          <div>
            <p className="font-medium">Endereço:</p>
            <p>Rua Bartolomeu Bueno da Silva, 1231 - Martim de Sá</p>
            <p>Caraguatatuba, SP - 11662-300</p>
          </div>

          <div>
            <p className="font-medium">Contato:</p>
            <p>
              TEL:{" "}
              <a href="tel:+5512981950786" className="hover:underline">
                +55 (12) 98195-0786
              </a>
            </p>
            <p>
              E-mail:{" "}
              <a
                href="mailto:ubuntucaragua@gmail.com"
                className="hover:underline"
              >
                ubuntucaragua@gmail.com
              </a>
            </p>
          </div>

          <div>
            <p className="font-medium">Horário de atendimento:</p>
            <p>Segunda à domingo, das 9h às 12h e das 14h às 17h</p>
          </div>
        </div>
      </div>

      {/* Developers credit */}
      <div
        ref={creditRef}
        className="px-6 pt-2 pb-6 text-center text-sm text-white/90"
      >
        <Link
          to="/desenvolvedores"
          onFocus={handleReveal}
          className="group inline-block cursor-pointer transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bg-secondary"
        >
          <span className="sr-only">
            Desenvolvido com amor pelos alunos do IFSP.
          </span>
          <span className="relative inline-block" aria-hidden="true">
            <span className="invisible inline-block pr-[0.15em] pb-1 whitespace-nowrap select-none">
              Desenvolvido com ♥ pelos{" "}
              <span className="font-medium">alunos do IFSP</span>.
            </span>
            <span
              key={pathname}
              className={`footer-typewriter absolute top-0 left-0 pb-1 text-left ${isVisible ? "is-visible" : ""}`}
            >
              Desenvolvido com <span className="text-red-400">♥</span> pelos{" "}
              <span className="font-medium underline decoration-white/40 underline-offset-4 transition-colors group-hover:text-bg-secondary group-hover:decoration-bg-secondary">
                alunos do IFSP
              </span>
              .
            </span>
          </span>
        </Link>
      </div>
    </footer>
  );
}
