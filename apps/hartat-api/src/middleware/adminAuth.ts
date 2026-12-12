import { createMiddleware } from "hono/factory"
import { HonoEnv } from "../types/hono"

interface JwkKey extends JsonWebKey {
    kid?: string
    kty: string
}

interface AccessCertsResponse {
    keys?: JwkKey[]
}

const JWKS_CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes
let cachedJwks: { teamDomain: string; expiresAt: number; keys: JwkKey[] } | null = null

async function timingSafeEqualString(a: string, b: string): Promise<boolean> {
    const encoder = new TextEncoder()
    const [aHash, bHash] = await Promise.all([
        crypto.subtle.digest("SHA-256", encoder.encode(a)),
        crypto.subtle.digest("SHA-256", encoder.encode(b)),
    ])

    return crypto.subtle.timingSafeEqual(aHash, bHash)
}

function base64UrlToUint8Array(input: string): Uint8Array {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=")
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
    }
    return bytes
}

function normalizeTeamDomain(teamDomain: string): string {
    return teamDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "")
}

async function getAccessJwks(teamDomain: string, forceRefresh = false): Promise<JwkKey[]> {
    const now = Date.now()
    if (!forceRefresh && cachedJwks && cachedJwks.teamDomain === teamDomain && cachedJwks.expiresAt > now) {
        return cachedJwks.keys
    }

    const normalizedDomain = normalizeTeamDomain(teamDomain)
    const res = await fetch(`https://${normalizedDomain}/cdn-cgi/access/certs`)
    if (!res.ok) {
        throw new Error(`Failed to fetch Cloudflare Access JWKS (${res.status})`)
    }

    const body = (await res.json()) as AccessCertsResponse
    const keys = body.keys ?? []
    cachedJwks = { teamDomain, expiresAt: now + JWKS_CACHE_TTL_MS, keys }
    return keys
}

async function verifyAccessJwt(token: string, teamDomain: string, expectedAud: string): Promise<boolean> {
    const parts = token.split(".")
    if (parts.length !== 3) return false

    try {
        const [headerB64, payloadB64, signatureB64] = parts
        const decoder = new TextDecoder()
        const header = JSON.parse(decoder.decode(base64UrlToUint8Array(headerB64))) as {
            alg?: string
            kid?: string
        }
        const payload = JSON.parse(decoder.decode(base64UrlToUint8Array(payloadB64))) as {
            iss?: string
            aud?: string | string[]
            exp?: number
            nbf?: number
        }

        if (header.alg !== "RS256" || !header.kid) return false

        const expectedIssuer = `https://${normalizeTeamDomain(teamDomain)}`
        if (typeof payload.iss !== "string" || payload.iss.replace(/\/+$/, "") !== expectedIssuer) {
            return false
        }

        const nowSeconds = Math.floor(Date.now() / 1000)
        if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) return false
        if (typeof payload.nbf === "number" && payload.nbf > nowSeconds) return false

        const audiences = Array.isArray(payload.aud) ? payload.aud : payload.aud ? [payload.aud] : []
        if (!audiences.includes(expectedAud)) return false

        let keys = await getAccessJwks(teamDomain)
        let jwk = keys.find((k) => k.kid === header.kid)
        if (!jwk) {
            // Key may have rotated while JWKS was cached; refetch once
            keys = await getAccessJwks(teamDomain, true)
            jwk = keys.find((k) => k.kid === header.kid)
        }
        if (!jwk) return false

        const cryptoKey = await crypto.subtle.importKey(
            "jwk",
            jwk,
            { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
            false,
            ["verify"]
        )

        const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`)
        const signature = base64UrlToUint8Array(signatureB64)

        return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, signature, signingInput)
    } catch {
        return false
    }
}

export const adminAuth = createMiddleware<HonoEnv>(async (c, next) => {
    const expectedSecret = c.env.ADMIN_API_SECRET

    // Fail closed in production if ADMIN_API_SECRET is missing; allow local dev on localhost/127.0.0.1
    if (!expectedSecret) {
        const { hostname } = new URL(c.req.url)
        const isLocalDev = hostname === "localhost" || hostname === "127.0.0.1"
        if (isLocalDev) {
            return await next()
        }
        return c.json({ message: "Admin authentication is not configured" }, 503)
    }

    const providedSecret = c.req.header("X-Admin-Secret")
    if (!providedSecret || !(await timingSafeEqualString(providedSecret, expectedSecret))) {
        return c.json({ message: "Unauthorized" }, 401)
    }

    // Optional defense-in-depth: also verify Cloudflare Access JWT if configured (fail closed on partial config)
    const teamDomain = c.env.CF_ACCESS_TEAM_DOMAIN
    const expectedAud = c.env.CF_ACCESS_AUD
    if (Boolean(teamDomain) !== Boolean(expectedAud)) {
        return c.json({ message: "Cloudflare Access authentication is misconfigured" }, 503)
    }
    if (teamDomain && expectedAud) {
        const accessJwt = c.req.header("Cf-Access-Jwt-Assertion")
        if (!accessJwt) {
            return c.json({ message: "Unauthorized" }, 401)
        }

        const isValid = await verifyAccessJwt(accessJwt, teamDomain, expectedAud)
        if (!isValid) {
            return c.json({ message: "Unauthorized" }, 401)
        }
    }

    return await next()
})
