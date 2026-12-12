import { Hono } from "hono";
import { HonoEnv } from "../types/hono";
import categoryRouter from "./public/category.public.router"
import eventRouter from "./public/event.public.router"
import imageRouter from "./public/image.public.router"
import postRouter from "./public/post.public.router"

const router = new Hono<HonoEnv>()

router.use('*', async (c, next) => {
    await next()
    if (c.req.method === 'GET' && c.res.status === 200 && !c.res.headers.has('Cache-Control')) {
        const isImage = /^\/images\/[^/]+$/.test(c.req.path)
        c.res.headers.set(
            'Cache-Control',
            isImage
                ? 'public, max-age=31536000, immutable'
                : 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
        )
    }
})

router.route('/categories', categoryRouter)

router.route('/events', eventRouter)

router.route('/images', imageRouter)

router.route('/posts', postRouter)

router.get('/', (c) => {
    return c.text('Hello public route!')
})

export default router