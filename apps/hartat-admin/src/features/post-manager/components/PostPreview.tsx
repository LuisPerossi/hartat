import { useEffect, useRef, useState } from "react"
import { Link, useBlocker, useNavigate } from "react-router-dom"
import { ArrowLeftIcon, CalendarBlankIcon, ClockCounterClockwiseIcon, PencilIcon, StarIcon } from "@phosphor-icons/react"
import { getImageUrl } from "@/config/env"
import type { Post } from "@hartat/types/posts"
import { sanitizePostHtml } from "@hartat/types/shared"
import { formatDateTime, getBannerAlignmentClass, isPostModified } from "../utils/format"
import CategoryBadge from "@/components/CategoryBadge"
import ImageLightbox, { type LightboxImage } from "./ImageLightbox"

interface PostPreviewProps {
    post: Post
    isDraft?: boolean
    returnTo?: string
    hasUnsavedChanges?: boolean
}

function PostPreview({
    post,
    isDraft = false,
    returnTo,
    hasUnsavedChanges = false
}: PostPreviewProps) {
    const navigate = useNavigate()
    const bypassBlockerRef = useRef(false)

    // Block browser tab close / reload when previewing unsaved changes
    useEffect(() => {
        if (!hasUnsavedChanges) return

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (bypassBlockerRef.current) return
            e.preventDefault()
            e.returnValue = ""
        }

        window.addEventListener("beforeunload", handleBeforeUnload)
        return () => window.removeEventListener("beforeunload", handleBeforeUnload)
    }, [hasUnsavedChanges])

    // Block in-app navigation when previewing unsaved changes (allow returning to editor via Voltar)
    const blocker = useBlocker(() => {
        if (bypassBlockerRef.current) return false
        return hasUnsavedChanges
    })

    useEffect(() => {
        if (blocker.state === "blocked") {
            const shouldLeave = window.confirm(
                "Você tem alterações não salvas. Deseja sair mesmo assim?"
            )
            if (shouldLeave) {
                blocker.proceed()
            } else {
                blocker.reset()
            }
        }
    }, [blocker])

    const formattedCreatedAt = post.createdAt
        ? formatDateTime(post.createdAt)
        : "Data indisponível"

    const modified = isPostModified(post.createdAt, post.updatedAt)
    const formattedUpdatedAt = modified ? formatDateTime(post.updatedAt) : null

    const bannerUrl = post.image?.key
        ? getImageUrl(post.image.key)
        : null
    const contentRef = useRef<HTMLDivElement>(null)
    const [lightbox, setLightbox] = useState<{
        images: LightboxImage[]
        index: number
    } | null>(null)

    const openLightboxForSrc = (clickedSrc: string, clickedAlt: string) => {
        const images: LightboxImage[] = []
        if (bannerUrl) {
            images.push({ src: bannerUrl, alt: post.title })
        }
        const contentImgs = contentRef.current?.querySelectorAll("img") ?? []
        contentImgs.forEach((img) => {
            if (img.src) {
                images.push({ src: img.src, alt: img.alt || "" })
            }
        })

        const matchIndex = images.findIndex((img) => img.src === clickedSrc)
        if (matchIndex >= 0) {
            setLightbox({ images, index: matchIndex })
        } else {
            setLightbox({ images: [{ src: clickedSrc, alt: clickedAlt }], index: 0 })
        }
    }

    const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement | null
        if (target?.tagName === "IMG") {
            const img = target as HTMLImageElement
            if (img.src) {
                openLightboxForSrc(img.src, img.alt || "")
            }
        }
    }

    const handleBack = () => {
        if (isDraft && returnTo) {
            bypassBlockerRef.current = true
            navigate(returnTo, { state: { draft: post }, replace: true })
        } else {
            navigate(-1)
        }
    }

    return (
        <div className="flex flex-col gap-5 max-w-7xl w-full mx-auto pb-16">
            {/* Top Navigation Bar */}
            <div className="flex items-center justify-between border-b border-gray-300 pb-4 flex-wrap gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 cursor-pointer"
                    >
                        <ArrowLeftIcon className="text-lg" />
                        Voltar
                    </button>

                    {post.slug && (
                        <span className="text-xs text-gray-400 font-mono">
                            /postagens/{post.slug}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    {post.isHighlighted && (
                        <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-200">
                            <StarIcon weight="fill" className="text-amber-500" />
                            Destaque na Home
                        </span>
                    )}

                    {isDraft && (
                        <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-full">
                            Modo Pré-visualização (Rascunho)
                        </span>
                    )}

                    {post.id > 0 && !isDraft && (
                        <Link
                            to={`/posts/edit/${post.id}`}
                            className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer transition-colors"
                        >
                            <PencilIcon className="text-base" />
                            Editar Postagem
                        </Link>
                    )}
                </div>
            </div>

            {/* Public Article Layout Preview (matching postagem.tsx with dashboard palette) */}
            <article className="bg-white rounded-lg border border-gray-300 overflow-hidden">
                {/* Full-bleed Cover Banner */}
                {bannerUrl && (
                    <div className="relative h-60 w-full overflow-hidden bg-gray-100 sm:h-80 lg:h-105">
                        <img
                            src={bannerUrl}
                            alt={post.title}
                            onClick={() => openLightboxForSrc(bannerUrl, post.title)}
                            className={`h-full w-full cursor-zoom-in object-cover ${getBannerAlignmentClass(post.bannerAlignment)}`}
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-black/35 to-transparent"
                        />
                    </div>
                )}

                {/* Article Content */}
                <div className="px-6 py-8 lg:px-10 lg:py-12">
                    {/* Header: Tag + Dates above, Title underneath */}
                    <header className="border-b border-gray-200 pb-6">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
                            {post.category && (
                                <CategoryBadge
                                    name={post.category.name}
                                    color={post.category.color}
                                />
                            )}

                            <span className="inline-flex items-center gap-1.5">
                                <CalendarBlankIcon size={15} className="text-gray-400" aria-hidden="true" />
                                <span>{post.createdAt ? `Postado em ${formattedCreatedAt}` : formattedCreatedAt}</span>
                            </span>

                            {formattedUpdatedAt && (
                                <span className="inline-flex items-center gap-1.5 text-gray-400">
                                    <ClockCounterClockwiseIcon size={15} aria-hidden="true" />
                                    <span>Modificado em {formattedUpdatedAt}</span>
                                </span>
                            )}
                        </div>

                        <h1 className="mt-4 text-3xl font-bold leading-snug text-balance text-gray-900 sm:text-4xl sm:leading-tight lg:text-5xl">
                            {post.title}
                        </h1>
                    </header>

                    {/* Rendered Rich Text (Quill HTML) */}
                    <div
                        ref={contentRef}
                        onClick={handleContentClick}
                        className="post-content-preview mt-8 wrap-break-word text-base leading-relaxed text-gray-900 sm:text-lg"
                        dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }}
                    />
                </div>
            </article>

            {/* Content Styling matching hartat-site/app/app.css (.post-content) */}
            <style>{`
                .post-content-preview {
                    white-space: pre-wrap;
                    tab-size: 4;
                }
                .post-content-preview > * + * {
                    margin-top: 0.625rem;
                }
                .post-content-preview p:has(> br:only-child) {
                    height: 0.5rem;
                    line-height: 0;
                    margin-top: 0;
                }
                .post-content-preview h1,
                .post-content-preview h2,
                .post-content-preview h3 {
                    font-weight: 700;
                    color: #111827;
                    line-height: 1.25;
                }
                .post-content-preview h1 {
                    font-size: 1.875rem;
                    margin-top: 2rem;
                }
                .post-content-preview h2 {
                    font-size: 1.5rem;
                    margin-top: 1.75rem;
                }
                .post-content-preview h3 {
                    font-size: 1.25rem;
                    margin-top: 1.5rem;
                }
                .post-content-preview .ql-align-center {
                    text-align: center;
                }
                .post-content-preview .ql-align-right {
                    text-align: right;
                }
                .post-content-preview .ql-align-justify {
                    text-align: justify;
                }
                .post-content-preview a {
                    color: #2563eb;
                    text-decoration: underline;
                    text-underline-offset: 2px;
                }
                .post-content-preview a:hover {
                    color: #1d4ed8;
                }
                .post-content-preview blockquote {
                    border-left: 4px solid #3b82f6;
                    background-color: #f9fafb;
                    padding: 0.75rem 1.25rem;
                    border-radius: 0 0.75rem 0.75rem 0;
                    font-style: italic;
                    color: #374151;
                }
                .post-content-preview ul {
                    list-style-type: disc;
                    padding-left: 1.5rem;
                }
                .post-content-preview ol {
                    list-style-type: decimal;
                    padding-left: 1.5rem;
                }
                .post-content-preview li[data-list="bullet"] {
                    list-style-type: disc;
                }
                .post-content-preview li[data-list="ordered"] {
                    list-style-type: decimal;
                }
                .post-content-preview li > .ql-ui {
                    display: none;
                }
                .post-content-preview li + li {
                    margin-top: 0.25rem;
                }
                .post-content-preview .ql-indent-1 {
                    margin-left: 1.5rem;
                }
                .post-content-preview .ql-indent-2 {
                    margin-left: 3rem;
                }
                .post-content-preview .ql-indent-3 {
                    margin-left: 4.5rem;
                }
                .post-content-preview .ql-indent-4 {
                    margin-left: 6rem;
                }
                .post-content-preview img {
                    max-width: 100%;
                    height: auto;
                    display: inline-block;
                    border-radius: 0.75rem;
                    margin: 0.5rem 0;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
                    cursor: zoom-in;
                }
                .post-content-preview span {
                    background-color: transparent !important;
                    color: inherit !important;
                }
            `}</style>

            {lightbox && (
                <ImageLightbox
                    images={lightbox.images}
                    currentIndex={lightbox.index}
                    onChangeIndex={(index) =>
                        setLightbox((prev) => (prev ? { ...prev, index } : null))
                    }
                    onClose={() => setLightbox(null)}
                />
            )}
        </div>
    )
}

export default PostPreview
