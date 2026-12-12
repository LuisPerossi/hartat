import { Context } from "hono";
import { ImageService } from "../service/ImageService";
import { BadRequestError } from "../error/BadRequestError";
import { idParser } from "../helper/idParser";
import { jsonParser } from "../helper/jsonParser";
import { validate } from "../helper/validate";
import { getImagesSchema, updateImageSchema } from "../schema/image.schema";

export class ImageController {
    constructor(private readonly service: ImageService) {}

    public async upload(c: Context) {
        const body = await c.req.parseBody({ all: true })

        const images = (Array.isArray(body.image) ? body.image : [ body.image ])
            .filter((v): v is File => v instanceof File)
        const thumbnails = (Array.isArray(body.thumbnail) ? body.thumbnail : [ body.thumbnail ])
            .filter((v): v is File => v instanceof File)

        if (images.length === 0) {
            throw new BadRequestError('At least one image file is required')
        }

        if (thumbnails.length !== images.length) {
            throw new BadRequestError('Each image must include a matching thumbnail')
        }

        const files = images.map((image, index) => ({
            image,
            thumbnail: thumbnails[index]
        }))

        const { uploadedImages, failedImages } = await this.service.upload(files)

        if (uploadedImages.length === 0) {
            return c.json({ message: 'Unable to upload file(s)', data: { uploadedImages, failedImages } }, 422)
        }

        if (failedImages.length > 0) {
            return c.json({ message: 'Partially uploaded files', data: { uploadedImages, failedImages } }, 207)
        }

        return c.json({ message: 'Uploaded file(s)', data: { uploadedImages, failedImages } }, 201)
    }

    public async getByKey(c: Context) {
        const key = c.req.param('key')
        const preview = c.req.query('preview')
        const previewMode = (preview !== undefined)

        if (!key) { throw new BadRequestError('Image key not provided') }
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) {
            throw new BadRequestError('Invalid image key')
        }

        const image = await this.service.getByKey(key, previewMode)

        const headers = new Headers()
        headers.set('Content-Type', image.httpMetadata?.contentType || 'application/octet-stream')
        headers.set('X-Content-Type-Options', 'nosniff')
        headers.set('Content-Length', String(image.size))
        if (image.httpEtag) {
            headers.set('ETag', image.httpEtag)
        }

        return c.body(image.body, 200, Object.fromEntries(headers.entries()))
    }

    public async getAll(c: Context) {
        const query = c.req.query()

        const getImages = validate(getImagesSchema, query)

        const { images, pagination } = await this.service.getAll(getImages)

        return c.json({ message: 'Retrieved images', data: { images, pagination } }, 200)
    }

    public async getById(c: Context) {
        const id = idParser(c.req)

        const image = await this.service.getById(id)

        return c.json({ message: 'Retrieved image', data: { image } }, 200)
    }

    public async update(c: Context) {
        const id = idParser(c.req)
        const body = await jsonParser(c.req)

        const updateImage = validate(updateImageSchema, body)

        const image = await this.service.update(id, updateImage)

        return c.json({ message: 'Updated image', data: { image } }, 200)
    }

    public async delete(c: Context) {
        const id = idParser(c.req)

        await this.service.delete(id)

        return c.json({ message: 'Deleted image' }, 200)
    }
}
