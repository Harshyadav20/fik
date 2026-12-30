/** Shown while a public page waits for the database. */
export default function PageLoading() {
  return (
    <div role="status" className="wrap animate-pulse pb-20 pt-10 sm:pt-16">
      <span className="sr-only">Loading</span>
      <div className="h-12 w-[28rem] max-w-full rounded-lg bg-sand" />
      <div className="mt-4 h-5 w-[36rem] max-w-full rounded-md bg-sand" />
      <div className="mt-12 grid gap-4">{[1, 2, 3].map((n) => <div key={n} className="h-44 rounded-2xl bg-sand" />)}</div>
    </div>
  );
}
