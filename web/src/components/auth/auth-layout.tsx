import { Link } from '@tanstack/react-router'

interface AuthLayoutProps {
  title: string
  subtitle: string
  quote?: {
    text: string
    book: string
    author: string
  }
  children: React.ReactNode
}

// No Navbar/Footer on auth pages per the component spec. The wordmark leads home.
export function AuthLayout({ title, subtitle, quote, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-svh flex-col lg:grid lg:grid-cols-[1fr_1.15fr]">
      <aside className="surface-dark flex flex-col px-5 py-4 md:px-8 lg:px-14 lg:py-10 xl:px-20">
        <Link to="/" className="self-start font-display text-2xl font-bold text-white no-underline">
          <span className="text-gold">Studie</span>4SU
        </Link>
        {quote && (
          <figure className="my-auto hidden max-w-[32rem] py-12 lg:block">
            <img
              src="/img/stickman-following2.svg"
              alt=""
              className="h-44 w-44 rounded-2xl bg-cream object-contain p-4"
            />
            <blockquote className="mt-10 text-balance font-display text-title font-bold text-cream">
              {quote.text}
            </blockquote>
            <figcaption className="mt-6 border-l-2 border-gold pl-4 leading-relaxed text-sage">
              <cite className="block not-italic text-cream">{quote.book}</cite>
              {quote.author}
            </figcaption>
          </figure>
        )}
      </aside>

      <main id="content" className="surface-light flex flex-1 justify-center px-5 py-10 md:px-8 lg:items-center lg:py-14">
        <div className="w-full max-w-[26rem]">
          <h1 className="font-display text-title font-bold">{title}</h1>
          <p className="mb-8 mt-2 leading-relaxed text-ink-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  )
}
