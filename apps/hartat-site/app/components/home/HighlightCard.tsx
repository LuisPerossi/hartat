import { Link } from "react-router";
import type { Post } from "@hartat/types/posts";
import {
  DEFAULT_FALLBACK_IMAGE,
  getBannerAlignmentClass,
  getImageUrl,
  stripHtml,
} from "@/lib/format";

interface HighlightCardProps {
  post: Post;
  mediaUrl: string;
}

export function HighlightCard({ post, mediaUrl }: HighlightCardProps) {
  const imageUrl =
    getImageUrl(mediaUrl, post.image?.key, { preview: true }) ??
    DEFAULT_FALLBACK_IMAGE;
  const summary = post.excerpt?.trim() || stripHtml(post.content);

  return (
    <Link
      to={`/postagens/${post.slug}`}
      className="group flex w-64 shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-[#F4E1CD] shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="h-36 w-full overflow-hidden bg-primary/30">
        <img
          src={imageUrl}
          alt={post.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
          }}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${post.image ? getBannerAlignmentClass(post.bannerAlignment) : "object-bottom"}`}
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-lg font-medium leading-snug text-black group-hover:text-secondary">
          {post.title}
        </h3>
        {summary && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-black/85">
            {summary}
          </p>
        )}
      </div>
    </Link>
  );
}
