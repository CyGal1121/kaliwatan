export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-2xl text-center">
        <h1 className="font-serif text-5xl font-bold text-primary-900">
          Kaliwatan
        </h1>
        <p className="mt-2 text-lg text-primary-600">
          Evidence-first genealogy for families who value truth
        </p>
        <p className="mt-8 text-muted-foreground">
          A private, evidence-based family history archive where every story can
          be traced back to who said it.
        </p>
        <div className="mt-12">
          <p className="text-sm text-muted-foreground">
            <em>Kaliwatan</em> — Visayan (Cebuano) for &quot;ancestors&quot;
          </p>
        </div>
      </div>
    </main>
  );
}
