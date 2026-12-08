import { useEffect, useRef, useState } from "react"
import { CheckIcon, LinkIcon } from "@phosphor-icons/react"
import { getPostUrl } from "@/config/env"

interface CopyPostUrlButtonProps {
    slug?: string
    iconClassName?: string
}

/**
 * Action button that copies the public URL of a post to the clipboard
 * and shows brief visual confirmation.
 */
function CopyPostUrlButton({ slug, iconClassName = "text-lg" }: CopyPostUrlButtonProps) {
    const [copied, setCopied] = useState(false)
    const timeoutRef = useRef<number | null>(null)

    useEffect(() => {
        return () => {
            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current)
            }
        }
    }, [])

    const handleCopy = async () => {
        if (!slug) return
        try {
            await navigator.clipboard.writeText(getPostUrl(slug))
            setCopied(true)
            if (timeoutRef.current !== null) {
                window.clearTimeout(timeoutRef.current)
            }
            timeoutRef.current = window.setTimeout(() => {
                setCopied(false)
                timeoutRef.current = null
            }, 1500)
        } catch (err) {
            console.error("Failed to copy post URL:", err)
        }
    }

    const label = !slug
        ? "Postagem sem slug"
        : copied
          ? "URL copiada!"
          : "Copiar URL da postagem"

    return (
        <button
            type="button"
            onClick={handleCopy}
            disabled={!slug}
            title={label}
            aria-label={label}
            className={`p-1.5 rounded-sm transition-colors ${
                !slug
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : copied
                      ? "bg-green-100 text-green-700 cursor-pointer"
                      : "bg-gray-200 hover:bg-gray-300 text-gray-700 cursor-pointer"
            }`}
        >
            {copied ? (
                <CheckIcon className={iconClassName} />
            ) : (
                <LinkIcon className={iconClassName} />
            )}
        </button>
    )
}

export default CopyPostUrlButton
