import { Image } from "../model/Image";
import { ImageRepository } from "../repository/ImageRepository";
import { GetImages, UpdateImage } from "../schema/image.schema";
import { NotFoundError } from "../error/NotFoundError";
import { BadRequestError } from "../error/BadRequestError";
import { imageDimensionsFromStream } from "image-dimensions";
import { FailedImage } from "@hartat/types/images";

const VALID_TYPES = [ 'image/png', 'image/jpeg', 'image/webp' ] as const
const MIME_TO_EXTENSION: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
}
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const MAX_THUMBNAIL_SIZE = 1 * 1024 * 1024 // 1MB
const MAX_IMAGE_PIXELS = 1920 * 1920
const MAX_THUMBNAIL_PIXELS = 600 * 600
const MAX_IMAGE_NAME_LENGTH = 200

function detectMimeFromMagicBytes(bytes: Uint8Array): string | null {
    if (bytes.length < 12) return null
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
        bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A
    ) {
        return 'image/png'
    }
    // JPEG: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
        return 'image/jpeg'
    }
    // WebP: RIFF....WEBP
    if (
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
        return 'image/webp'
    }
    return null
}

export interface ImageUploadPair {
    image: File
    thumbnail: File
}

const createFailedImage = ({ name, type, size }: File, cause: string): FailedImage => ({ name, type, size, cause })

export class ImageService {
    constructor(private readonly repository: ImageRepository) {}

    private async validateFile(file: File, maxSize: number, maxPixels: number, label: 'File' | 'Thumbnail'): Promise<{ error: string | null; detectedMime: string | null }> {
        if (!(VALID_TYPES as readonly string[]).includes(file.type)) {
            return { error: label === 'Thumbnail' ? 'Invalid thumbnail file type' : 'Invalid file type', detectedMime: null }
        }

        if (file.size > maxSize) {
            const limitMb = Math.round(maxSize / (1024 * 1024))
            return { error: `${label} size exceeds the ${limitMb}Mb limit`, detectedMime: null }
        }

        const headerBytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
        const detectedMime = detectMimeFromMagicBytes(headerBytes)
        if (!detectedMime) {
            return { error: label === 'Thumbnail' ? 'Invalid thumbnail image format' : 'Invalid image format', detectedMime: null }
        }

        const dimensions = await imageDimensionsFromStream(file.stream())

        if (dimensions === undefined) {
            return { error: label === 'Thumbnail' ? 'Unable to read thumbnail image data' : 'Unable to read image data', detectedMime: null }
        }

        const totalPixels = dimensions.width * dimensions.height

        if (totalPixels > maxPixels) {
            return {
                error: label === 'Thumbnail'
                    ? `Thumbnail dimensions exceed the ${maxPixels} total pixels limit`
                    : `Image dimensions exceed the ${maxPixels} total pixels limit`,
                detectedMime: null
            }
        }

        return { error: null, detectedMime }
    }

    public async upload(files: ImageUploadPair[]) {
        if (files.length > 5) { throw new BadRequestError('Maximum of 5 images per upload') }

        const validPairs: Array<ImageUploadPair & { detectedMime: string }> = []
        const uploadedImages: Image[] = []
        const failedImages: FailedImage[] = []

        // Validates image + thumbnail pairs without heavy CPU/WASM processing
        for (const pair of files) {
            const { error: imageError, detectedMime } = await this.validateFile(pair.image, MAX_FILE_SIZE, MAX_IMAGE_PIXELS, 'File')
            if (imageError || !detectedMime) {
                failedImages.push(createFailedImage(pair.image, imageError ?? 'Invalid image format'))
                continue
            }

            const { error: thumbnailError } = await this.validateFile(pair.thumbnail, MAX_THUMBNAIL_SIZE, MAX_THUMBNAIL_PIXELS, 'Thumbnail')
            if (thumbnailError) {
                failedImages.push(createFailedImage(pair.image, thumbnailError))
                continue
            }

            validPairs.push({ ...pair, detectedMime })
        }

        // If there are no valid images left, return
        if (validPairs.length === 0) { return { uploadedImages, failedImages } }

        // Proceed with upload and storage
        for (const { image, thumbnail, detectedMime } of validPairs) {
            const dotIndex = image.name.lastIndexOf('.')
            const rawName = (dotIndex > 0 ? image.name.substring(0, dotIndex) : image.name).trim() || 'image'
            const data = {
                key: crypto.randomUUID(),
                name: rawName.slice(0, MAX_IMAGE_NAME_LENGTH),
                extension: MIME_TO_EXTENSION[detectedMime] ?? '.webp'
            }

            const result = await this.repository.upload(image, thumbnail, data)

            if (result === null) {
                failedImages.push(createFailedImage(image, 'Unable to store image, please try again'))
                continue
            }

            uploadedImages.push(Image.fromDatabase(result))
        }

        return { uploadedImages, failedImages }
    }

    public async getByKey(key: string, previewMode: boolean) {
        const image = await this.repository.getByKey(`${key}${previewMode ? '_thumbnail' : ''}`)

        if (image === null) { throw new NotFoundError('Image not found') }

        return image
    }

    public async getById(id: number) {
        const data = await this.repository.getById(id)

        if (data === null) { throw new NotFoundError('Image not found') }

        return Image.fromDatabase(data)
    }

    public async getAll(getImages: GetImages) {
        const data = await this.repository.getAll(getImages)
        const count = await this.repository.count(getImages.search)

        const { page, limit } = getImages
        const images: Image[] = []

        const pagination = {
            currentPage: page,
            perPage: limit,
            totalPages: Math.ceil(count / limit),
            totalRecords: count
        }

        for (const d of data) {
            images.push(Image.fromDatabase(d))
        }

        return { images, pagination }
    }

    public async update(id: number, updateImage: UpdateImage) {
        const data = await this.repository.update(id, updateImage)

        if (data === null) { throw new NotFoundError('Image not found') }

        return Image.fromDatabase(data)
    }

    public async delete(id: number) {
        const deleted = await this.repository.delete(id)

        if (!deleted) { throw new NotFoundError('Image not found') }
    }
}