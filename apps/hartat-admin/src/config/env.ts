export const API_URL: string = __API_URL__
export const PUBLIC_API_URL: string = __PUBLIC_API_URL__
export const MEDIA_URL: string = __MEDIA_URL__
export const SITE_URL: string = __SITE_URL__

if (!API_URL) { throw new Error('API_URL variable not configured in wrangler.jsonc') }
if (!PUBLIC_API_URL) { throw new Error('PUBLIC_API_URL variable not configured in wrangler.jsonc') }
if (!MEDIA_URL) { throw new Error('MEDIA_URL variable not configured in wrangler.jsonc') }
if (!SITE_URL) { throw new Error('SITE_URL variable not configured in wrangler.jsonc') }

export function getImageUrl(key: string, options?: { preview?: boolean }): string {
    if (MEDIA_URL.endsWith('/images')) {
        const query = options?.preview ? '?preview=true' : ''
        return `${MEDIA_URL}/${encodeURIComponent(key)}${query}`
    }
    const objectKey = options?.preview ? `${key}_thumbnail` : key
    return `${MEDIA_URL}/${encodeURIComponent(objectKey)}`
}

export function getPostUrl(slug: string): string {
    return `${SITE_URL}/postagens/${encodeURIComponent(slug)}`
}
