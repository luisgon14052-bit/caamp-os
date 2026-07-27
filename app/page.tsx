export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black">
      <div className="text-center">
        <h1 className="text-7xl font-bold tracking-tight text-white">
          CAAMP OS
        </h1>

        <p className="mt-4 text-lg text-zinc-500">
          Studio Management System
        </p>

        <div className="mt-10">
          <a
            href="/dashboard"
            className="inline-flex items-center rounded-2xl bg-white px-6 py-3 font-medium text-black transition hover:scale-[1.02] hover:bg-zinc-200"
          >
            Enter Dashboard
          </a>
        </div>
      </div>
    </main>
  );
}