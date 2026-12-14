import type { ReactNode } from 'react'

export function Hero({ children }: { children: ReactNode }) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-paprika-100/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-10 size-72 rounded-full bg-basil-50 blur-3xl"
      />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 pt-14 pb-10 text-center sm:px-6 sm:pt-20 sm:pb-14">
        <p className="mb-4 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold tracking-widest text-paprika-600 uppercase ring-1 ring-paprika-100">
          Recipes from around the world
        </p>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl lg:text-7xl">
          What&apos;s <span className="text-paprika-500 italic">Cooking?</span>
        </h1>
        <p className="mt-4 text-lg text-ink-soft sm:text-xl">Find your next favorite dish.</p>
        <div className="mt-8 w-full max-w-xl">{children}</div>
      </div>
    </section>
  )
}
