interface ProxyEnv {
    API?: Fetcher
    ADMIN_API_SECRET?: string
}

export const onRequest: PagesFunction<ProxyEnv> = async (context) => {
    const api = context.env.API
    if (!api) {
        return new Response(
            JSON.stringify({ message: "API service binding is not configured" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        )
    }

    const incomingUrl = new URL(context.request.url)
    const targetPath = incomingUrl.pathname.replace(/^\/api(?=\/|$)/, "") || "/"

    // Prevent protocol-relative URL authority confusion (e.g. /api//localhost/...)
    if (!targetPath.startsWith("/") || targetPath.startsWith("//")) {
        return new Response(
            JSON.stringify({ message: "Invalid proxy path" }),
            { status: 400, headers: { "Content-Type": "application/json" } }
        )
    }

    const targetUrl = new URL("https://hartat-api.internal")
    targetUrl.pathname = targetPath
    targetUrl.search = incomingUrl.search

    const headers = new Headers(context.request.headers)
    headers.delete("host")
    // Prevent clients from spoofing the server-to-server secret
    headers.delete("X-Admin-Secret")

    const isAdminRoute = targetPath === "/admin" || targetPath.startsWith("/admin/")
    if (isAdminRoute && context.env.ADMIN_API_SECRET) {
        headers.set("X-Admin-Secret", context.env.ADMIN_API_SECRET)
    }

    const method = context.request.method.toUpperCase()
    const hasBody = method !== "GET" && method !== "HEAD"

    const upstreamRequest = new Request(targetUrl.toString(), {
        method,
        headers,
        body: hasBody ? context.request.body : undefined,
        redirect: "manual",
    })

    return await api.fetch(upstreamRequest)
}
