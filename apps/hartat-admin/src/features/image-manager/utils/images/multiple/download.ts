import { API_URL } from "@/config/env"
import type { Image } from "@hartat/types/images"
import type { MessageOnlyResponse } from "@hartat/types/shared"
import JSZip from "jszip"

interface DownloadSelectedImagesProps {
    selectedImages: Map<string, Image>
}

export async function downloadSelectedImages({ selectedImages }: DownloadSelectedImagesProps) {
    let errorCount = 0
    const zip = new JSZip()
    const usedNames = new Map<string, number>()

    for (const [, image] of selectedImages) {
        const baseName = `${image.name}${image.extension}`
        const count = usedNames.get(baseName) ?? 0
        usedNames.set(baseName, count + 1)
        const fileName = count === 0 ? baseName : `${image.name} (${count + 1})${image.extension}`
        const imageUrl = `${API_URL}/admin/images/${encodeURIComponent(image.key)}`

        try {
            const res = await fetch(imageUrl)

            if (res.ok === false) {
                console.error(`Unable to download ${fileName}`)
                let message = `Failed to download image (${res.status})`
                try {
                    const body = await res.json() as MessageOnlyResponse
                    if (body?.message) message = body.message
                } catch {
                    // ignore non-JSON error body
                }
                throw new Error(message)
            }

            const blob = await res.blob()
            zip.file(fileName, blob)
        } catch(err) {
            console.error(err)
            errorCount++
        }
    }
    
    const content = await zip.generateAsync({ type: 'blob' })
    return { errorCount, content }
}