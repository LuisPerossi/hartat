export interface BaseApiResponse<T = never>{
    message: string,
    data?: T
}

export interface MessageOnlyResponse extends Omit<BaseApiResponse, 'data'> {}

export interface ValidationErrorResponse extends BaseApiResponse<{
    formErrors: string[],
    fieldErrors: Record<string, string[] | undefined>
}> {}

export interface Pagination {
    currentPage: number,
    perPage: number,
    totalPages: number,
    totalRecords: number
}

export {
    MAX_POST_CONTENT_LENGTH,
    normalizeHttpUrl,
    isSafeHttpUrl,
    toSafeHttpUrl,
    sanitizePostHtml,
} from './sanitize'