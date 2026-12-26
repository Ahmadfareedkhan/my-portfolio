/**
 * Blog articles, newest first.
 *
 * Adding one here is the whole job. Its page at /blog/<slug>/, the row on the
 * blog page, the links from the service and case study it belongs to, the
 * sitemap entry, the link-preview card, its place in llms.txt and its audit
 * all follow. If this list is ever empty the blog page asks search engines not
 * to index it and stays out of the sitemap, because an empty page has nothing
 * to be found for.
 *
 * WRITING RULES (the ones in projects.ts and services.ts apply here too)
 * - Written from a project that was done, with something in it that nobody else
 *   could have written: a measurement, a mistake, a decision and its reason. A
 *   general explainer ("What is RAG?") competes with the companies that make
 *   the tools, and loses.
 * - Anyone can follow it. Plain words first; the exact technical name goes
 *   where a reader who wants it will find it (a table's small print, a link).
 *   Short paragraphs, and nothing a client would have to look up.
 * - It has to look made, not generated: a drawing or a table that carries part
 *   of the explanation, in the site's own style. No stock pictures, no
 *   generated pictures, no picture that is only decoration.
 * - Facts come from the project's code history, notes and messages, checked
 *   again while writing. Say what did not work, and how sure you are of what
 *   did. A client's words are never quoted.
 * - Reviewed by the owner before it goes live. One at a time, never a batch.
 * - Say a thing once. An article does not reuse sentences from the case study
 *   it draws on; it goes further into one part of it and links to the rest.
 *   `npm run audit` fails when the same run of words turns up in two places.
 * - Client anonymity holds: Pearson and PwC (via TenX) are the only names.
 * - `metaTitle` is the complete <title>, 60 characters at most, and
 *   `metaDescription` is 120-160. `npm run audit` enforces both.
 */

/** One thing that was tried, and how it went. */
export type Attempt = {
  when: string;
  /** In plain words. */
  what: string;
  /** The exact setting, for the reader who wants to look it up. */
  setting?: string;
  result: string;
  /** Marks the one that worked. */
  worked?: boolean;
};

/** What an article is made of, besides headings. */
export type PostBlock =
  /** A paragraph. [these words](/an-address/) become a link. */
  | string
  | { attempts: Attempt[] }
  /** One line from the work itself, set large. `source` may contain links. */
  | { quote: string; source: string }
  /** A drawing, authored in src/components/ArticleBlocks.tsx. */
  | { drawing: "turn-taking"; caption: string };

export type Post = {
  slug: string;
  /** The page's <h1>, and its name in the list. */
  title: string;
  metaTitle: string;
  metaDescription: string;
  /** One or two sentences: the list's teaser and the article's opening. */
  summary: string;
  /** What it is about, in a word or two: "RAG", "AI agents", "MCP servers". */
  topic: string;
  sections: { heading: string; body: PostBlock[] }[];
  /** Slugs of the services and case studies it belongs to. They link to each other. */
  services: string[];
  studies: string[];
  /** ISO dates (YYYY-MM-DD). `updated` moves only when the substance does. */
  published: string;
  updated: string;
};

export const posts: Post[] = [
  {
    slug: "why-voice-agents-cut-themselves-off",
    title: "Why Voice Agents Cut Themselves Off",
    metaTitle: "Why Voice AI Agents Cut Themselves Off, and What Fixed It",
    metaDescription:
      "Why a voice agent stops in the middle of a sentence when someone coughs, what I tried on a real app, setting by setting, and the one change that fixed it.",
    summary:
      "I built a voice app that kept stopping halfway through its own sentences. This is why it happened, what I tried, and what finally fixed it.",
    topic: "Voice agents",
    // Sources, all from the project: the commits of 2 to 11 September 2026 that
    // changed the session settings, and the conversation with the client from
    // 3 September to 25 December. The client raised the cut-offs on 3, 4 and
    // 10 September and not once after the model was changed on the 11th.
    sections: [
      {
        heading: "A cough was enough",
        body: [
          "The app is a [voice companion](/case-studies/real-time-voice-ai-companion/). You press a button and talk, and it talks back. The day after I sent out the first version, the client told me it kept going quiet in the middle of a sentence.",
          "It took very little. A cough would do it, or a sneeze, or a dog barking outside.",
          "The client did like being able to cut in when it went off topic. So it still had to stop for a person, just not for a dog."
        ]
      },
      {
        heading: "Why it happens",
        body: [
          "Most voice agents take turns. While you talk, it waits. While it talks, you wait. But the microphone stays on the whole time, because if it switched off you could never interrupt.",
          "So while the agent is talking, something has to decide whether you have started talking too. In the version I was using, that came down to sound. If the microphone picked up something that could be speech, the agent stopped to let you talk.",
          {
            drawing: "turn-taking",
            caption:
              "The same moment with each kind of model. The dashed part is what the agent never got to say."
          },
          "It can even set itself off. On a phone speaker, the agent's voice comes out of one end of the phone and goes back in at the other, and the agent takes it for a person. [Other developers have hit the same thing](https://community.openai.com/t/realtime-api-starts-to-answer-itself-with-mic-speaker-setup/977801)."
        ]
      },
      {
        heading: "What I tried",
        body: [
          "In order, mistakes included. The small print is the exact setting, if you want to look it up.",
          {
            attempts: [
              {
                when: "4 September",
                what: "Made it more patient",
                setting: "semantic_vad, eagerness: low",
                result: "Less than two hours later it was still cutting out."
              },
              {
                when: "4 September",
                what: "Made it ignore quieter sounds, and filtered the background noise",
                setting: "server_vad, threshold: 0.75, noise_reduction: far_field",
                result: "I went back to the first kind of detection the same evening."
              },
              {
                when: "4 September",
                what: "Added a mute button",
                result:
                  "It works whenever you press it. Six days later the client was still asking me to stop the cut-offs."
              },
              {
                when: "10 September",
                what: "Made it more patient, again",
                setting: "semantic_vad, eagerness: low",
                result: "Gone the next day, with everything above it except the button."
              },
              {
                when: "11 September",
                what: "Changed the model",
                setting: "gpt-realtime-2.1 to gpt-live-1",
                result: "No cut-off reported since, in more than three months.",
                worked: true
              }
            ]
          },
          "The first one could not have worked, and I tried it twice. [That setting](https://developers.openai.com/api/docs/guides/realtime-vad) is about how long the agent waits before it answers you. My problem was at the other end: what makes it stop.",
          "Turning up the volume threshold only goes so far. A cough right next to the phone is louder than somebody talking quietly.",
          "The mute button came closest, but it asks you to look after the microphone while you are trying to have a conversation."
        ]
      },
      {
        heading: "What fixed it",
        body: [
          "On 10 September, OpenAI released [GPT-Live-1](https://openai.com/index/introducing-gpt-live-1-in-the-api/), a voice model that listens while it talks. It is closer to a phone call: both people can make a sound at once, and nobody has to stop because of it.",
          "I moved the app over the next day and deleted the detection settings. One line of plain English took their place.",
          {
            quote: "Stop speaking when the user interrupts. Listen to what they say.",
            source:
              "From the app's instructions. The wording is [OpenAI's own suggestion](https://developers.openai.com/api/docs/guides/live-prompting)."
          },
          "That works because the model hears the cough and the words together, and can judge which one is a person asking it to stop.",
          "I have not run a formal test. What I have is one client, a few testers, and no complaint about it since."
        ]
      },
      {
        heading: "If you are building one",
        body: [
          "Start with a model that can listen while it talks. OpenAI is already replacing the one I used: GPT-Live-1 [shuts down on 1 June 2027](https://developers.openai.com/api/docs/deprecations), and new projects should use GPT-Live-1.1.",
          "Keep a mute button as well. It is one small icon, and some rooms are just loud.",
          "Before you show it to anyone, put the phone on a table with the speaker on, let it talk, and cough."
        ]
      }
    ],
    services: ["ai-voice-agent-development-services"],
    studies: ["real-time-voice-ai-companion"],
    published: "2026-12-26",
    updated: "2026-12-26"
  }
];

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
