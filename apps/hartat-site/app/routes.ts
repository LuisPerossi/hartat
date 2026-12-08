import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  route("sitemap.xml", "routes/sitemap.xml.ts"),
  layout("components/layout/SiteLayout.tsx", [
    index("routes/home.tsx"),
    route("sobre", "routes/sobre.tsx"),
    route("postagens", "routes/postagens.tsx"),
    route("postagens/:slug", "routes/postagem.tsx"),
    route("programacao", "routes/programacao.tsx"),
    route("desenvolvedores", "routes/desenvolvedores.tsx"),
  ]),
] satisfies RouteConfig;
