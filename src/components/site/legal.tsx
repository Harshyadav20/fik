import { PageIntro } from "./page-intro";

const id = (heading: string) => heading.toLowerCase().replace(/[^a-z]+/g, "-");

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: readonly (readonly [string, readonly string[]])[] }) {
  return (
    <>
      <PageIntro title={title}>{intro}</PageIntro>
      <div className="wrap grid gap-x-16 gap-y-8 pb-24 lg:grid-cols-[16rem_1fr] lg:items-start">
        <nav aria-label="On this page" className="lg:sticky lg:top-28">
          <h2 className="mb-2 text-base">On this page</h2>
          <ul className="border-l border-line">{sections.map(([h]) => <li key={h}><a href={`#${id(h)}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-muted hover:border-brand hover:text-ink">{h}</a></li>)}</ul>
        </nav>
        <div className="card max-w-3xl divide-y divide-line px-5 sm:px-9">
          {sections.map(([heading, items]) => (
            <section key={heading} id={id(heading)} className="py-7">
              <h2 className="text-xl">{heading}</h2>
              <div className="mt-2.5 space-y-3 text-ink-soft">{items.map((text) => <p key={text}>{text}</p>)}</div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
