import { postPath } from "@/data/paths";
import type { Post } from "@/data/posts";

/** The articles that go further into what a page covers. Nothing when there are none. */
export function FromTheBlog({ articles }: { articles: Post[] }) {
  if (articles.length === 0) return null;
  return (
    <div className="mt-14 border-t border-rule pt-8">
      <p className="label">From the blog</p>
      <ul className="mt-3 space-y-2">
        {articles.map((post) => (
          <li key={post.slug}>
            <a href={postPath(post.slug)} className="link-underline text-[1.0625rem]">
              {post.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
