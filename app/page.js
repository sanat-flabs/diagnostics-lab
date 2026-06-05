export default function ApexPage() {
  const domain = process.env.SITES_DOMAIN || 'lvh.me:3001';
  return (
    <main className="min-h-screen grid place-items-center bg-slate-950 text-slate-100 px-6">
      <div className="text-center max-w-lg">
        <h1 className="text-4xl font-extrabold text-cyan-400">Flabs Sites</h1>
        <p className="mt-4 text-slate-400">
          This is the serving layer for lab websites. Each published lab lives on its own subdomain, e.g.{' '}
          <code className="text-cyan-300">ayushlabs.{domain}</code>.
        </p>
        <p className="mt-6 text-sm text-slate-500">There is no site at this apex domain.</p>
      </div>
    </main>
  );
}
