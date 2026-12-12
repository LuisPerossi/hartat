export const MAX_POST_CONTENT_LENGTH = 500_000

const ALLOWED_TAGS = new Set([
    "p", "br", "strong", "b", "em", "i", "u", "s", "del",
    "blockquote", "ol", "ul", "li",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "a", "img", "span", "pre", "code", "sub", "sup", "hr",
])

const VOID_TAGS = new Set(["br", "img", "hr"])

const DROP_WITH_CONTENT_TAGS = [
    "script", "style", "iframe", "object", "embed", "noscript",
    "template", "svg", "math", "form", "textarea", "title", "head",
]

const ALLOWED_DATA_LIST = new Set(["ordered", "bullet", "checked", "unchecked"])

const SAFE_CLASS_PATTERN = /^ql-[a-z0-9-]+$/i
const SAFE_DIMENSION_PATTERN = /^\d+(?:\.\d+)?(?:px|%)?$/i

function decodeBasicEntities(value: string): string {
    return value
        .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
            const cp = Number.parseInt(hex, 16)
            return Number.isFinite(cp) ? String.fromCodePoint(cp) : ""
        })
        .replace(/&#(\d+);?/g, (_, dec) => {
            const cp = Number.parseInt(dec, 10)
            return Number.isFinite(cp) ? String.fromCodePoint(cp) : ""
        })
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
}

function escapeAttr(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
}

/**
 * Normalizes a user-entered HTTP(S) URL.
 * - Allows explicit http:// and https:// URLs.
 * - Auto-prepends https:// when no scheme is provided (e.g. "instagram.com/hartat").
 * - Rejects dangerous schemes (javascript:, data:, file:, etc.) and malformed values.
 */
export function normalizeHttpUrl(value: string): string | null {
    const trimmed = value.trim()
    if (!trimmed || /[\u0000-\u001f\u007f\s]/.test(trimmed)) return null

    // Reject protocol-relative URLs (//example.com)
    if (trimmed.startsWith("//")) return null

    // If an explicit scheme is present, allow ONLY http: or https:
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
        try {
            const parsed = new URL(trimmed)
            if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
                return null
            }
            return trimmed
        } catch {
            return null
        }
    }

    // No scheme provided: auto-prepend https:// and validate hostname
    const candidate = `https://${trimmed}`
    try {
        const parsed = new URL(candidate)
        const host = parsed.hostname
        if (
            !host ||
            !host.includes(".") ||
            host.startsWith(".") ||
            host.endsWith(".") ||
            host.includes("..")
        ) {
            return null
        }
        return candidate
    } catch {
        return null
    }
}

/**
 * Returns true only for valid http:// or https:// URLs.
 */
export function isSafeHttpUrl(value: string): boolean {
    try {
        const parsed = new URL(value.trim())
        return parsed.protocol === "http:" || parsed.protocol === "https:"
    } catch {
        return false
    }
}

/**
 * Returns a safe http:// or https:// URL (auto-prepending https:// when omitted), or null if invalid/unsafe.
 */
export function toSafeHttpUrl(value?: string | null): string | null {
    if (!value) return null
    return normalizeHttpUrl(value)
}

function isSafeLinkHref(raw: string): boolean {
    const decoded = decodeBasicEntities(raw).replace(/[\u0000-\u001f\u007f\s]+/g, "")
    if (!decoded) return false
    if (decoded.startsWith("#") || (decoded.startsWith("/") && !decoded.startsWith("//"))) {
        return true
    }
    try {
        const parsed = new URL(decoded)
        return (
            parsed.protocol === "http:" ||
            parsed.protocol === "https:" ||
            parsed.protocol === "mailto:" ||
            parsed.protocol === "tel:"
        )
    } catch {
        return false
    }
}

function isSafeImageSrc(raw: string): boolean {
    const decoded = decodeBasicEntities(raw).replace(/[\u0000-\u001f\u007f\s]+/g, "")
    if (!decoded) return false
    if (decoded.startsWith("/") && !decoded.startsWith("//")) {
        return true
    }
    try {
        const parsed = new URL(decoded)
        return parsed.protocol === "http:" || parsed.protocol === "https:"
    } catch {
        return false
    }
}

function parseAttributes(attrString: string): Array<[string, string]> {
    const attrs: Array<[string, string]> = []
    const attrRegex = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
    let match: RegExpExecArray | null
    while ((match = attrRegex.exec(attrString)) !== null) {
        const name = match[1].toLowerCase()
        const value = match[2] ?? match[3] ?? match[4] ?? ""
        attrs.push([name, value])
    }
    return attrs
}

function sanitizeTag(tagName: string, attrString: string, isClosing: boolean): string {
    const lower = tagName.toLowerCase()
    if (!ALLOWED_TAGS.has(lower)) {
        return ""
    }

    if (isClosing) {
        return VOID_TAGS.has(lower) ? "" : `</${lower}>`
    }

    const attrs = parseAttributes(attrString)
    const safeAttrs: string[] = []
    let hasBlankTarget = false
    let hasRel = false

    for (const [name, rawVal] of attrs) {
        if (name.startsWith("on")) continue

        if (name === "class") {
            const safeClasses = rawVal
                .split(/\s+/)
                .filter((cls) => SAFE_CLASS_PATTERN.test(cls))
            if (safeClasses.length > 0) {
                safeAttrs.push(`class="${escapeAttr(safeClasses.join(" "))}"`)
            }
            continue
        }

        if (lower === "a") {
            if (name === "href" && isSafeLinkHref(rawVal)) {
                safeAttrs.push(`href="${escapeAttr(rawVal.trim())}"`)
            } else if (name === "target" && rawVal === "_blank") {
                hasBlankTarget = true
                safeAttrs.push(`target="_blank"`)
            } else if (name === "rel") {
                hasRel = true
                safeAttrs.push(`rel="noopener noreferrer"`)
            }
        } else if (lower === "img") {
            if (name === "src" && isSafeImageSrc(rawVal)) {
                safeAttrs.push(`src="${escapeAttr(rawVal.trim())}"`)
            } else if (name === "alt") {
                safeAttrs.push(`alt="${escapeAttr(rawVal)}"`)
            } else if ((name === "width" || name === "height") && SAFE_DIMENSION_PATTERN.test(rawVal.trim())) {
                safeAttrs.push(`${name}="${escapeAttr(rawVal.trim())}"`)
            }
        } else if (lower === "li") {
            if (name === "data-list" && ALLOWED_DATA_LIST.has(rawVal)) {
                safeAttrs.push(`data-list="${rawVal}"`)
            }
        } else if (lower === "span") {
            if (name === "contenteditable" && rawVal === "false") {
                safeAttrs.push(`contenteditable="false"`)
            }
        }
    }

    if (lower === "a" && hasBlankTarget && !hasRel) {
        safeAttrs.push(`rel="noopener noreferrer"`)
    }

    const attrOut = safeAttrs.length > 0 ? ` ${safeAttrs.join(" ")}` : ""
    return `<${lower}${attrOut}>`
}

/**
 * Sanitizes rich-text HTML (Quill output) using a strict tag and attribute allowlist.
 * Safe for both Cloudflare Workers SSR and browser runtimes.
 */
export function sanitizePostHtml(html: string): string {
    if (!html) return ""

    let cleaned = html
        // Remove HTML comments
        .replace(/<!--[\s\S]*?-->/g, "")

    // Strip dangerous container elements along with their inner content
    for (const tag of DROP_WITH_CONTENT_TAGS) {
        const pairRegex = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, "gi")
        const unclosedRegex = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*$`, "gi")
        cleaned = cleaned.replace(pairRegex, "").replace(unclosedRegex, "")
    }

    // Filter remaining tags through allowlist
    cleaned = cleaned.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^<>]*)>/g, (_, slash: string, tagName: string, rest: string) => {
        return sanitizeTag(tagName, rest, slash === "/")
    })

    return cleaned
}
