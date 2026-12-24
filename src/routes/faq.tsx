import { createFileRoute } from '@tanstack/react-router'
import Search from 'lucide-react/icons/search'
import { useMemo, useState } from 'react'
import { Container } from '#/components/layout/Container.tsx'
import { PageIntro } from '#/components/layout/PageIntro.tsx'
import {
  FAQ,
  FAQ_CATEGORIES,
  FAQ_ENTRIES,
  type FaqCategory,
} from '#/lib/faq.ts'
import { createSeoHead } from '#/lib/seo.ts'
import { SectionLabel } from '#/components/common/Typography.tsx'

export const Route = createFileRoute('/faq')({
  component: FaqPage,
  head: () => ({
    ...createSeoHead({
      path: '/faq',
      title: 'FAQ and Help | Comprimage',
      description:
        'Find answers about local image processing, privacy, formats, compression, resizing, upscaling, and batch workflows in Comprimage.',
      breadcrumb: 'FAQ and Help',
      faq: FAQ_ENTRIES,
    }),
  }),
})

const CATEGORY =
  'block shrink-0 rounded-control px-[0.8rem] py-[0.7rem] text-left whitespace-nowrap text-body-text transition-colors duration-(--motion-fast) ease-arrive hover:bg-brand-soft hover:text-brand-ink data-[active=true]:bg-brand-soft data-[active=true]:text-brand-ink'

function FaqPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<FaqCategory | 'all'>('all')
  const normalizedQuery = query.trim().toLowerCase()
  const results = useMemo(
    () =>
      FAQ.filter((entry) => {
        const matchesCategory =
          category === 'all' || entry.category === category
        const matchesQuery =
          !normalizedQuery ||
          `${entry.question} ${entry.answer}`
            .toLowerCase()
            .includes(normalizedQuery)
        return matchesCategory && matchesQuery
      }),
    [category, normalizedQuery],
  )

  return (
    <Container className="py-12 sm:py-16 terminal:animate-page-arrive">
      <PageIntro
        title="Questions, answered"
        description="Find quick answers about processing images locally and get more from every Comprimage tool."
        className="max-w-3xl"
      />

      <div className="mt-8 flex min-h-14 items-center gap-3 rounded-panel border bg-surface px-4 transition-[border-color,box-shadow] duration-(--motion-standard) ease-arrive terminal:focus-within:border-brand terminal:focus-within:ring-3 terminal:focus-within:ring-brand-soft">
        <Search className="text-muted-foreground size-5 shrink-0" aria-hidden />
        <label className="sr-only" htmlFor="faq-search">
          Search help articles
        </label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search help articles"
          className="text-foreground h-14 min-w-0 flex-1 bg-transparent terminal:outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="FAQ categories">
          <SectionLabel className="mb-3">Browse by topic</SectionLabel>
          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
            <button
              type="button"
              className={CATEGORY}
              data-active={category === 'all'}
              onClick={() => setCategory('all')}
            >
              All questions
            </button>
            {FAQ_CATEGORIES.map((item) => (
              <button
                type="button"
                className={CATEGORY}
                data-active={category === item.id}
                key={item.id}
                onClick={() => setCategory(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <section aria-live="polite" aria-label="Frequently asked questions">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-foreground text-2xl font-bold tracking-[-0.03em]">
              {category === 'all'
                ? 'All questions'
                : FAQ_CATEGORIES.find((item) => item.id === category)?.label}
            </h2>
            <span className="text-muted-foreground font-mono tabular-nums text-xs">
              {results.length} {results.length === 1 ? 'answer' : 'answers'}
            </span>
          </div>

          {results.length > 0 ? (
            <div className="border-t">
              {results.map(({ question, answer }) => (
                <details
                  key={question}
                  data-slot="faq-item"
                  className="group border-b"
                >
                  <summary className="text-foreground flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 font-semibold terminal:outline-none transition-colors marker:hidden hover:text-brand focus-visible:text-brand">
                    <span>{question}</span>
                    <span
                      className="mr-1 size-[0.55rem] shrink-0 transform-[rotate(45deg)_translateY(-0.15rem)] border-r-[1.5px] border-b-[1.5px] border-current transition-transform duration-(--motion-standard) ease-arrive group-open:transform-[rotate(225deg)_translate(-0.1rem,-0.1rem)]"
                      aria-hidden
                    />
                  </summary>
                  <div className="min-h-0 overflow-hidden">
                    <p className="text-body-text max-w-3xl pb-5 pr-8 text-sm leading-7">
                      {answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <div className="border-border bg-surface-subtle border p-6">
              <h3 className="text-foreground font-semibold">
                No answers found
              </h3>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                Try a shorter search or choose another topic.
              </p>
            </div>
          )}
        </section>
      </div>
    </Container>
  )
}
