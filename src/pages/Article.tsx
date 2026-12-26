import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { ArticleBlock } from "@/components/ArticleBlocks";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StartProject } from "@/components/StartProject";
import { BLOG_PATH, cardImage, postPath, servicePath, studyPath } from "@/data/paths";
import { getPost, type Post } from "@/data/posts";
import { profile } from "@/data/profile";
import { studyProjects } from "@/data/projects";
import { services } from "@/data/services";
import { useDocumentHead } from "@/hooks/use-document-head";
import { formatDate } from "@/lib/dates";
import { slugify } from "@/lib/slug";
import { articleJsonLd } from "@/lib/structured-data";
import NotFound from "./NotFound";

/** Minutes at an unhurried 200 words each, tables and captions included. */
const readingMinutes = (post: Post) =>
  Math.max(1, Math.round(JSON.stringify(post.sections).split(/\s+/).length / 200));

/** One blog article. The text comes from src/data/posts.ts. */
function ArticlePage({ post }: { post: Post }) {
  const path = postPath(post.slug);
  const image = cardImage(path);
  const jsonLd = useMemo(() => articleJsonLd(post, image), [post, image]);

  // The kind of work it is about, and the projects it was written from.
  const related = [
    ...services
      .filter((s) => post.services.includes(s.slug))
      .map((s) => ({ title: s.title, href: servicePath(s.slug) })),
    ...studyProjects
      .filter((p) => post.studies.includes(p.slug))
      .map((p) => ({ title: p.title, href: studyPath(p.slug) }))
  ];

  useDocumentHead({
    title: post.metaTitle,
    description: post.metaDescription,
    path,
    image,
    imageAlt: `${post.title}: an article by ${profile.name}, ${profile.role}.`,
    type: "article",
    published: post.published,
    modified: post.updated,
    jsonLd
  });

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <article>
          <header className="shell pt-32 md:pt-44">
            <p className="label">
              <a href={BLOG_PATH} className="transition-colors hover:text-foreground">
                Blog
              </a>
              <span className="mx-2 text-muted-foreground">/</span>
              {post.topic}
            </p>
            <h1 className="mt-8 max-w-[22ch] text-balance text-display font-medium">{post.title}</h1>
            <p className="mt-10 max-w-measure text-lead text-muted-foreground">{post.summary}</p>
            <p className="mt-10 font-mono text-meta text-muted-foreground">
              {profile.name}, <time dateTime={post.published}>{formatDate(post.published)}</time>
              {post.updated !== post.published && (
                <>
                  {" "}
                  (updated <time dateTime={post.updated}>{formatDate(post.updated)}</time>)
                </>
              )}
              <br />
              {readingMinutes(post)} minute read
            </p>
          </header>

          <div className="shell mt-20 md:mt-28">
            <div className="grid gap-12 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-8 md:col-start-3">
                {post.sections.map((section) => (
                  <section key={section.heading} id={slugify(section.heading)} className="mb-14 last:mb-0">
                    <h2 className="text-statement font-medium tracking-tight">{section.heading}</h2>
                    {/* Full-strength text, unlike the other pages: this one is
                        read from top to bottom, not scanned. */}
                    <div className="mt-6 space-y-5 text-body">
                      {section.body.map((block, i) => (
                        <ArticleBlock key={i} block={block} />
                      ))}
                    </div>
                  </section>
                ))}

                {related.length > 0 && (
                  <div className="mt-16 border-t border-rule pt-8">
                    <p className="label">Related</p>
                    <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
                      {related.map((r) => (
                        <a key={r.href} href={r.href} className="link-underline">
                          {r.title}
                        </a>
                      ))}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </article>

        <StartProject />
      </main>

      <SiteFooter />
    </div>
  );
}

/** An unknown slug renders the 404 page: see the note in CaseStudy.tsx. */
const Article = () => {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? getPost(slug) : undefined;
  return post ? <ArticlePage post={post} /> : <NotFound />;
};

export default Article;
