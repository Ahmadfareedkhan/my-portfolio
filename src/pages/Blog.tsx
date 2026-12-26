import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StartProject } from "@/components/StartProject";
import { pages } from "@/data/pages";
import { BLOG_PATH, cardImage, postPath, servicePath, studyPath } from "@/data/paths";
import { posts, type Post } from "@/data/posts";
import { profile } from "@/data/profile";
import { getProject } from "@/data/projects";
import { getService } from "@/data/services";
import { useDocumentHead } from "@/hooks/use-document-head";
import { formatDate } from "@/lib/dates";
import { blogJsonLd } from "@/lib/structured-data";

const page = pages.blog;
const JSON_LD = blogJsonLd(posts);

function PostRow({ post }: { post: Post }) {
  return (
    <article className="group border-b border-rule">
      <a href={postPath(post.slug)} className="block py-10 md:py-14">
        <div className="grid gap-6 md:grid-cols-12 md:gap-8">
          <p className="font-mono text-meta text-muted-foreground md:col-span-3">
            <time dateTime={post.published}>{formatDate(post.published)}</time>
            <br />
            {post.topic}
          </p>
          <div className="md:col-span-9">
            <h2 className="text-statement font-medium tracking-tight transition-colors group-hover:text-primary">
              {post.title}
            </h2>
            <p className="mt-4 max-w-measure text-body text-muted-foreground">{post.summary}</p>
            <span className="mt-7 inline-flex items-baseline gap-2 text-[0.9375rem] font-medium text-primary">
              Read the article
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                &rarr;
              </span>
            </span>
          </div>
        </div>
      </a>
    </article>
  );
}

/**
 * What the page shows before there is an article. It says so, and sends the
 * reader to pages that do exist. No sample cards: a card that opens nothing is
 * the first thing a client would click.
 */
function NoArticlesYet() {
  return (
    <div className="pt-10 md:pt-14">
      <h2 className="text-statement font-medium tracking-tight">No articles yet.</h2>
      <p className="mt-4 max-w-measure text-body text-muted-foreground">
        Until the first one is published, these pages go into the most detail.
      </p>
      <ul className="mt-10 md:mt-14">
        {page.topics.map((topic) => {
          const service = getService(topic.service);
          const project = getProject(topic.study);
          return (
            <li
              key={topic.name}
              className="grid gap-3 border-t border-rule py-8 md:grid-cols-12 md:gap-8"
            >
              <h3 className="text-[1.0625rem] font-medium md:col-span-3">{topic.name}</h3>
              <div className="md:col-span-9">
                <p className="max-w-measure text-body text-muted-foreground">{topic.text}</p>
                <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
                  {service && (
                    <a href={servicePath(service.slug)} className="link-underline">
                      {service.title}
                    </a>
                  )}
                  {project?.study && (
                    <a href={studyPath(project.slug)} className="link-underline">
                      {project.title}
                    </a>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const Blog = () => {
  useDocumentHead({
    title: page.metaTitle,
    description: page.metaDescription,
    path: BLOG_PATH,
    // Out of search until there is something on it to find (src/data/posts.ts).
    noindex: posts.length === 0,
    image: cardImage(BLOG_PATH),
    imageAlt: `${page.title} by ${profile.name}, ${profile.role}.`,
    jsonLd: JSON_LD
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <header className="shell pt-32 md:pt-44">
          <p className="label">
            <a href="/" className="transition-colors hover:text-foreground">
              Home
            </a>
            <span className="mx-2 text-muted-foreground">/</span>
            Blog
          </p>
          <h1 className="mt-8 max-w-[18ch] text-balance text-display font-medium">{page.title}</h1>
          <p className="mt-10 max-w-measure text-lead text-muted-foreground">{page.lead}</p>
        </header>

        <section id="articles" className="shell mt-16 md:mt-20">
          <div className="border-t border-rule">
            {posts.length > 0 ? (
              posts.map((post) => <PostRow key={post.slug} post={post} />)
            ) : (
              <NoArticlesYet />
            )}
          </div>
        </section>

        <StartProject />
      </main>

      <SiteFooter />
    </div>
  );
};

export default Blog;
