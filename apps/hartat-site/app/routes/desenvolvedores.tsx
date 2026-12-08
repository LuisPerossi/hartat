import { Link } from "react-router";
import type { Route } from "./+types/desenvolvedores";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Desenvolvedores — Espaço Hartãt" },
    {
      name: "description",
      content: "Página dos desenvolvedores do site do Espaço Hartãt.",
    },
    { name: "robots", content: "noindex" },
  ];
}

export default function Desenvolvedores() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-center justify-center px-6 py-20 text-center">
      <h2 className="font-serif text-2xl font-bold text-ink sm:text-3xl sm:whitespace-nowrap">
        Parece que você chegou cedo demais...
      </h2>
      <p className="mt-4 text-base text-secondary sm:whitespace-nowrap">
        Ainda não há nada para ver aqui, mas teremos novidades em breve!
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center rounded-full bg-secondary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink"
      >
        Voltar ao início
      </Link>
    </div>
  );
}
