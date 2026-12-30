export default function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-5">
      <span className="sr-only">Loading</span>
      <div className="h-12 w-72 rounded-lg bg-sand" />
      <div className="h-32 rounded-2xl bg-sand" />
      <div className="h-64 rounded-2xl bg-sand" />
    </div>
  );
}
