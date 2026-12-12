import { useEffect, useState } from "react"
import {
    CaretLeftIcon,
    CaretRightIcon,
    MagnifyingGlassMinusIcon,
    MagnifyingGlassPlusIcon,
    XIcon
} from "@phosphor-icons/react"

export interface LightboxImage {
    src: string
    alt: string
}

interface ImageLightboxProps {
    images: LightboxImage[]
    currentIndex: number
    onChangeIndex: (index: number) => void
    onClose: () => void
}

function ImageLightbox({
    images,
    currentIndex,
    onChangeIndex,
    onClose
}: ImageLightboxProps) {
    const [isZoomed, setIsZoomed] = useState(false)

    const image = images[currentIndex]
    const hasMultiple = images.length > 1

    const goPrev = () => {
        setIsZoomed(false)
        onChangeIndex((currentIndex - 1 + images.length) % images.length)
    }

    const goNext = () => {
        setIsZoomed(false)
        onChangeIndex((currentIndex + 1) % images.length)
    }

    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = "hidden"

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose()
            } else if (hasMultiple && e.key === "ArrowLeft") {
                setIsZoomed(false)
                onChangeIndex((currentIndex - 1 + images.length) % images.length)
            } else if (hasMultiple && e.key === "ArrowRight") {
                setIsZoomed(false)
                onChangeIndex((currentIndex + 1) % images.length)
            }
        }

        window.addEventListener("keydown", handleKeyDown)
        return () => {
            document.body.style.overflow = previousOverflow
            window.removeEventListener("keydown", handleKeyDown)
        }
    }, [currentIndex, hasMultiple, images.length, onChangeIndex, onClose])

    if (!image) return null

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={image.alt || "Visualização de imagem"}
            className="fixed inset-0 z-50 bg-black/88 backdrop-blur-xs"
            onClick={onClose}
        >
            {/* Floating Top Bar */}
            <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-3 text-white sm:px-6">
                <div
                    className="pointer-events-auto min-w-0 text-sm text-white/90"
                    onClick={(e) => e.stopPropagation()}
                >
                    {hasMultiple && (
                        <span className="rounded-full bg-black/55 px-3 py-1 font-medium tabular-nums shadow-md backdrop-blur-sm">
                            {currentIndex + 1} / {images.length}
                        </span>
                    )}
                </div>

                <div
                    className="pointer-events-auto flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        type="button"
                        onClick={() => setIsZoomed((prev) => !prev)}
                        aria-label={isZoomed ? "Reduzir zoom" : "Ampliar imagem"}
                        title={isZoomed ? "Reduzir zoom" : "Ampliar imagem"}
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/80"
                    >
                        {isZoomed ? (
                            <MagnifyingGlassMinusIcon size={20} weight="bold" aria-hidden="true" />
                        ) : (
                            <MagnifyingGlassPlusIcon size={20} weight="bold" aria-hidden="true" />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar visualização"
                        title="Fechar (Esc)"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/80"
                    >
                        <XIcon size={20} weight="bold" aria-hidden="true" />
                    </button>
                </div>
            </div>

            {/* Full-Viewport Image Container */}
            <div
                className={`relative flex h-full w-full ${
                    isZoomed ? "overflow-auto p-6" : "items-center justify-center overflow-hidden p-4 sm:p-8"
                }`}
            >
                {hasMultiple && !isZoomed && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            goPrev()
                        }}
                        aria-label="Imagem anterior"
                        className="absolute left-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-black/80 sm:left-5"
                    >
                        <CaretLeftIcon size={22} weight="bold" aria-hidden="true" />
                    </button>
                )}

                <img
                    src={image.src}
                    alt={image.alt}
                    onClick={(e) => {
                        e.stopPropagation()
                        setIsZoomed((prev) => !prev)
                    }}
                    className={
                        isZoomed
                            ? "m-auto h-auto max-w-none cursor-zoom-out rounded-lg shadow-2xl"
                            : "max-h-full max-w-full cursor-zoom-in rounded-lg object-contain shadow-2xl transition-transform"
                    }
                    style={isZoomed ? { minWidth: "min(150vw, 1400px)" } : undefined}
                />

                {hasMultiple && !isZoomed && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            goNext()
                        }}
                        aria-label="Próxima imagem"
                        className="absolute right-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-black/80 sm:right-5"
                    >
                        <CaretRightIcon size={22} weight="bold" aria-hidden="true" />
                    </button>
                )}
            </div>

            {/* Floating Caption (hidden while zoomed so it doesn't obstruct the image) */}
            {image.alt && !isZoomed && (
                <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-6">
                    <span
                        className="pointer-events-auto rounded-full bg-black/55 px-4 py-1.5 text-center text-sm text-white/90 shadow-md backdrop-blur-sm"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {image.alt}
                    </span>
                </div>
            )}
        </div>
    )
}

export default ImageLightbox
