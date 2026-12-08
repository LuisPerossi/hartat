import { createRequestHandler, RouterContextProvider } from "react-router";
import { cloudflareContext } from "../app/lib/cloudflare.server";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request, env, ctx) {
    const context = new RouterContextProvider();
    context.set(cloudflareContext, { env, ctx });
    const response = await requestHandler(request, context);

    if (
      request.method === "GET" &&
      response.status === 200 &&
      !response.headers.has("Cache-Control")
    ) {
      const headers = new Headers(response.headers);
      headers.set(
        "Cache-Control",
        "public, max-age=60, s-maxage=300, stale-while-revalidate=86400",
      );
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    return response;
  },
} satisfies ExportedHandler<Env>;
