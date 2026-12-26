/**
 * Structured data (schema.org JSON-LD) for every page type.
 *
 * One connected graph rather than a loose block per page: the person, the
 * site, each service and each case study have stable `@id`s and refer to one
 * another, so a crawler that reads any single page learns how it relates to
 * the person behind it. Each page repeats the small Person and WebSite nodes
 * because crawlers read pages one at a time and cannot follow an `@id` to a
 * definition on a different URL.
 *
 * Structured data must describe what the page visibly says. Nothing here
 * states a fact that is not also in the rendered text, and every value comes
 * from the same data files the pages render from.
 */

import { pages } from "@/data/pages";
import { BLOG_PATH, CASE_STUDIES_PATH, postPath, servicePath, studyPath } from "@/data/paths";
import type { Post } from "@/data/posts";
import { education, profile, roles } from "@/data/profile";
import type { Project } from "@/data/projects";
import { services, type Service } from "@/data/services";
import { SITE_NAME, SITE_URL } from "@/hooks/use-document-head";

const abs = (path: string) => `${SITE_URL}${path}`;

const PERSON_ID = abs("/#person");
const WEBSITE_ID = abs("/#website");

export const serviceUrl = (slug: string) => abs(servicePath(slug));
export const projectUrl = (slug: string) => abs(studyPath(slug));
const postUrl = (slug: string) => abs(postPath(slug));
const serviceId = (slug: string) => `${serviceUrl(slug)}#service`;

/** A service as other pages refer to it: its name and where it lives. */
const serviceRef = (s: Service) => ({
  "@type": "Service",
  "@id": serviceId(s.slug),
  name: s.title,
  url: serviceUrl(s.slug)
});

/** The site, named. This is where Google takes the site name in results from. */
const websiteNode = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: abs("/"),
  name: SITE_NAME,
  description: profile.summary,
  inLanguage: "en",
  publisher: { "@id": PERSON_ID }
};

/** Enough of the person for a page other than the home page to stand alone. */
const personStub = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: profile.name,
  jobTitle: profile.role,
  url: abs("/"),
  sameAs: [profile.upwork, profile.github, profile.linkedin]
};

// A role with an open-ended period ("2025 —") is the current one.
const currentRole = roles.find((r) => /—\s*$/.test(r.period));

/** The full person, defined once, on the home page. */
const personNode = {
  ...personStub,
  description: profile.summary,
  image: {
    "@type": "ImageObject",
    url: abs("/lovable-uploads/portrait-1040.jpg"),
    width: 1040,
    height: 1300
  },
  email: `mailto:${profile.email}`,
  address: {
    "@type": "PostalAddress",
    addressLocality: profile.city,
    addressCountry: profile.countryCode
  },
  ...(currentRole && { worksFor: { "@type": "Organization", name: currentRole.company } }),
  alumniOf: { "@type": "CollegeOrUniversity", name: education.institution },
  hasCredential: education.certifications.map((c) => ({
    "@type": "EducationalOccupationalCredential",
    name: c.name,
    credentialCategory: "certificate",
    recognizedBy: { "@type": "Organization", name: c.issuer }
  })),
  knowsAbout: [
    "Large language models",
    "AI agents",
    "Retrieval-augmented generation",
    "Model Context Protocol",
    "Voice AI",
    "Document AI",
    "Computer vision",
    "Machine learning engineering",
    "MLOps"
  ],
  makesOffer: services.map((s) => ({
    "@type": "Offer",
    // Named in words in the home page's FAQ; the audit checks that they are.
    areaServed: profile.regionsServed,
    itemOffered: serviceRef(s)
  }))
};

const breadcrumb = (id: string, trail: { name: string; url: string }[]) => ({
  "@type": "BreadcrumbList",
  "@id": id,
  itemListElement: trail.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: item.url
  }))
});

/** Home page: a profile page whose subject is the person. */
export function homeJsonLd(page: { title: string; description: string; modified: string }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode,
      {
        "@type": "ProfilePage",
        "@id": abs("/#profilepage"),
        url: abs("/"),
        name: page.title,
        description: page.description,
        inLanguage: "en",
        dateModified: page.modified,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID }
      },
      personNode
    ]
  };
}

const HOME = { name: "Home", url: abs("/") };
const CASE_STUDIES = { name: "Case studies", url: abs(CASE_STUDIES_PATH) };
const BLOG = { name: "Blog", url: abs(BLOG_PATH) };

/** The case studies page: a collection whose subject is the list itself. */
export function caseStudiesJsonLd(projects: Project[]) {
  const { url } = CASE_STUDIES;

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode,
      personStub,
      breadcrumb(`${url}#breadcrumb`, [HOME, CASE_STUDIES]),
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: pages.caseStudies.title,
        description: pages.caseStudies.metaDescription,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        mainEntity: { "@id": `${url}#list` }
      },
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        numberOfItems: projects.length,
        itemListElement: projects.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.title,
          url: projectUrl(p.slug)
        }))
      }
    ]
  };
}

/** The blog page. Lists its articles once there are any. */
export function blogJsonLd(posts: Post[]) {
  const { url } = BLOG;

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode,
      personStub,
      breadcrumb(`${url}#breadcrumb`, [HOME, BLOG]),
      {
        "@type": "Blog",
        "@id": `${url}#blog`,
        url,
        name: pages.blog.title,
        description: pages.blog.metaDescription,
        inLanguage: "en",
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        isPartOf: { "@id": WEBSITE_ID },
        ...(posts.length > 0 && {
          blogPost: posts.map((p) => ({
            "@type": "BlogPosting",
            "@id": `${postUrl(p.slug)}#article`,
            headline: p.title,
            url: postUrl(p.slug),
            datePublished: p.published
          }))
        })
      }
    ]
  };
}

/** One article of the blog. */
export function articleJsonLd(post: Post, image: string) {
  const url = postUrl(post.slug);

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode,
      personStub,
      breadcrumb(`${url}#breadcrumb`, [BLOG, { name: post.title, url }]),
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.metaDescription,
        abstract: post.summary,
        url,
        mainEntityOfPage: url,
        image: abs(image),
        datePublished: post.published,
        dateModified: post.updated,
        inLanguage: "en",
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        isPartOf: { "@id": WEBSITE_ID },
        articleSection: post.topic,
        about: services.filter((s) => post.services.includes(s.slug)).map(serviceRef)
      }
    ]
  };
}

/** Case study: an article by the person, filed under the case studies. */
export function caseStudyJsonLd(project: Project, image: string) {
  const study = project.study;
  if (!study) return undefined;
  const url = projectUrl(project.slug);

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode,
      personStub,
      breadcrumb(`${url}#breadcrumb`, [
        CASE_STUDIES,
        { name: project.title, url }
      ]),
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: project.title,
        // The <title> without what follows the bar ("Case Study", the client).
        alternativeHeadline: study.metaTitle.split(" | ")[0],
        description: study.metaDescription,
        abstract: study.plain,
        url,
        mainEntityOfPage: url,
        image: abs(image),
        datePublished: study.published,
        dateModified: study.updated,
        inLanguage: "en",
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        isPartOf: { "@id": WEBSITE_ID },
        keywords: project.stack.join(", "),
        // The services this project is evidence for.
        about: services.filter((s) => s.proof.includes(project.slug)).map(serviceRef)
      }
    ]
  };
}

/** Service page: the service on offer, plus the questions the page answers. */
export function serviceJsonLd(service: Service, proof: Project[]) {
  const url = serviceUrl(service.slug);

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode,
      personStub,
      breadcrumb(`${url}#breadcrumb`, [
        { name: "Services", url: abs("/#services") },
        { name: service.title, url }
      ]),
      {
        "@type": "Service",
        "@id": serviceId(service.slug),
        name: service.title,
        serviceType: service.title,
        description: service.lead,
        url,
        provider: { "@id": PERSON_ID },
        // No areaServed here. The regions are named in words on the home page
        // only, and structured data may not say what its page does not.
        // The case studies that show this service delivered.
        subjectOf: proof.map((p) => ({
          "@type": "Article",
          "@id": `${projectUrl(p.slug)}#article`,
          headline: p.title,
          url: projectUrl(p.slug)
        }))
      },
      {
        // FAQ rich results are gone from Google (May 2026), but the markup is
        // still valid schema and still tells any parser which text is a
        // question and which is its answer.
        "@type": ["WebPage", "FAQPage"],
        "@id": url,
        url,
        name: service.title,
        description: service.metaDescription,
        inLanguage: "en",
        datePublished: service.published,
        dateModified: service.updated,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": serviceId(service.slug) },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        mainEntity: service.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a }
        }))
      }
    ]
  };
}
