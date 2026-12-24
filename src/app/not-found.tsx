import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="cinema-container flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-black uppercase tracking-[0.25em] text-[#e50914]">404</p>
      <h1 className="mt-2 font-headline text-4xl font-black text-white sm:text-6xl">
        Title not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-300">
        That page doesn&apos;t exist or may have been moved. Browse what&apos;s streaming on OTT right now.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="cinema-button cinema-button-primary">Go Home</Link>
        <Link href="/discover" className="cinema-button cinema-button-secondary">Discover titles</Link>
      </div>
    </div>
  );
}
