import Head from "next/head";

// Shown when a cached page can't be built, such as when the database is briefly slow. Without this
// file Next.js would send a bare "Internal Server Error"; an error page in app/ isn't used for those.
export default function ServerError() {
  return (
    <>
      <Head><title>Something went wrong | SingJam</title></Head>
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-xl font-semibold text-slate-900">This page couldn&apos;t load</h1>
        <p className="text-sm text-slate-600">Something went wrong on our side. It usually clears up in a moment.</p>
        <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-400">
          Try again
        </button>
        <a href="/" className="text-sm font-medium text-amber-700 hover:underline">Go to the home page</a>
      </main>
    </>
  );
}
