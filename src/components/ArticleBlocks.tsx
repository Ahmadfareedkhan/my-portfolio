import type { ReactNode } from "react";
import type { Attempt, PostBlock } from "@/data/posts";

/**
 * The parts of a blog article besides its headings: paragraphs with links, a
 * record of what was tried, a line set large, and drawings.
 *
 * Drawings are built from HTML, like the case studies' diagrams: a fixed
 * picture scaled to a phone shrinks its labels until nobody can read them.
 * The accent colour means one thing in all of them: this is what made it stop,
 * or this is what worked.
 */

/** Keeps a model's name on one line: "GPT-Live-" at the end of one reads as a mistake. */
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(/(GPT-[\w.-]*\w)/).map((part, i) =>
        i % 2 ? (
          <span key={i} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
}

/** Text in which [these words](/an-address/) are links. */
function RichText({ text }: { text: string }) {
  // Splitting on two groups gives: text, words, address, text, words, address...
  const parts = text.split(/\[([^\]]+)\]\(([^)\s]+)\)/);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 3 === 0) return <Words key={i} text={part} />;
        if (i % 3 === 2) return null;
        const href = parts[i + 1];
        const elsewhere = /^https?:/.test(href);
        return (
          <a
            key={i}
            href={href}
            className="link-underline"
            {...(elsewhere && { target: "_blank", rel: "noopener noreferrer" })}
          >
            <Words text={part} />
          </a>
        );
      })}
    </>
  );
}

/** A sound as a recorder would draw it: one bar for each moment, as tall as it is loud. */
function Sound({ bars, says }: { bars: number[]; says: string }) {
  return (
    <span className="block pb-3 pl-3 md:pb-4 md:pl-4">
      <svg
        aria-hidden="true"
        width={bars.length * 5 - 2}
        height={24}
        className="mb-2 block fill-current"
      >
        {bars.map((height, i) => (
          <rect key={i} x={i * 5} y={(24 - height) / 2} width={3} height={height} rx={1.5} />
        ))}
      </svg>
      {says}
    </span>
  );
}

const COUGH = [8, 22, 14, 5];
const SPEECH = [6, 13, 9, 18, 12, 20, 8, 14, 6];

/** One line of a timeline: what it is on the left, then the moment itself. */
function Lane({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[3.25rem_1fr] md:grid-cols-[5.5rem_1fr]">
      <span className="label self-center">{label}</span>
      <div className="flex">{children}</div>
    </div>
  );
}

const SAID = "bg-secondary px-3 py-4 text-foreground md:px-5 md:py-6";
const LOST =
  "border-y border-l-2 border-r border-dashed border-input border-l-primary px-3 py-4 text-muted-foreground [border-left-style:solid] md:px-4 md:py-6";

/** A cough in the middle of a sentence, with each kind of model. */
function TurnTaking() {
  return (
    <div className="space-y-14 text-meta md:space-y-16 md:text-[1.0625rem] md:leading-snug">
      <div>
        <p className="text-[1.0625rem] font-medium md:text-[1.25rem]">Takes turns</p>
        <div className="mt-6">
          <Lane label="Hears">
            <span className="w-[45%]" />
            <span className="w-[55%] border-l-2 border-primary text-primary">
              <Sound bars={COUGH} says="a cough" />
            </span>
          </Lane>
          <Lane label="Says">
            <span className={`w-[45%] ${SAID}`}>That sounds like a lot to</span>
            <span className={`w-[55%] ${LOST}`}>carry on your own.</span>
          </Lane>
        </div>
        <p className="mt-5 text-muted-foreground">
          It hears a sound, takes it for you, and stops.
        </p>
      </div>

      <div>
        <p className="text-[1.0625rem] font-medium md:text-[1.25rem]">Listens while it talks</p>
        <div className="mt-6">
          <Lane label="Hears">
            <span className="w-[45%]" />
            <span className="w-[25%] border-l border-input text-muted-foreground">
              <Sound bars={COUGH} says="a cough" />
            </span>
            <span className="w-[30%] border-l-2 border-primary text-primary">
              <Sound bars={SPEECH} says="“Hang on.”" />
            </span>
          </Lane>
          <Lane label="Says">
            <span className={`w-[70%] ${SAID}`}>That sounds like a lot to carry on your own. Does anyone</span>
            <span className={`w-[30%] ${LOST}`}>else know?</span>
          </Lane>
        </div>
        <p className="mt-5 text-muted-foreground">
          It hears the cough and carries on. It stops when you speak.
        </p>
      </div>
    </div>
  );
}

const DRAWINGS = { "turn-taking": TurnTaking };

function Attempts({ items }: { items: Attempt[] }) {
  return (
    <ol className="border-b border-rule">
      {items.map((item) => (
        <li
          key={`${item.when} ${item.what}`}
          className="grid gap-x-8 gap-y-3 border-t border-rule py-6 md:grid-cols-12"
        >
          <p
            className={`tabular font-mono text-meta md:col-span-3 md:pt-1 ${
              item.worked ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {item.when}
          </p>
          <div className="md:col-span-5">
            <p className="text-[1.0625rem] font-medium">{item.what}</p>
            {item.setting && (
              <p className="mt-2 break-words font-mono text-meta text-muted-foreground">{item.setting}</p>
            )}
          </div>
          <p className={`text-[0.9375rem] leading-relaxed md:col-span-4 ${item.worked ? "text-primary" : ""}`}>
            {item.result}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function ArticleBlock({ block }: { block: PostBlock }) {
  if (typeof block === "string") {
    return (
      <p className="max-w-measure text-pretty">
        <RichText text={block} />
      </p>
    );
  }

  if ("attempts" in block) {
    return (
      <div className="py-6">
        <Attempts items={block.attempts} />
      </div>
    );
  }

  if ("quote" in block) {
    return (
      <figure className="py-6">
        <blockquote className="max-w-[24ch] border-l-2 border-primary pl-6 text-statement font-medium tracking-tight">
          {block.quote}
        </blockquote>
        <figcaption className="mt-5 pl-6 text-meta text-muted-foreground">
          <RichText text={block.source} />
        </figcaption>
      </figure>
    );
  }

  const Drawing = DRAWINGS[block.drawing];
  return (
    <figure className="py-6">
      <div className="border-y border-rule py-8 md:py-10">
        <Drawing />
      </div>
      <figcaption className="mt-4 text-meta text-muted-foreground">{block.caption}</figcaption>
    </figure>
  );
}
