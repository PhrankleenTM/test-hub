// first page for everyone
import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-200 px-6 py-4">
        <span className="text-xl font-semibold text-primary">TestHub</span>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="text-4xl font-bold">Computer-based testing, made simple.</h1>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">
          Create tests, take them online, and get results, all in one workspace.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-xl font-semibold">I am a Test Setter</h2>
            <p className="mt-2 text-slate-600">
              Create a workspace, build tests, publish them and grade results.
            </p>
            <div className="mt-5 flex gap-3">
              <Link
                className="rounded-lg bg-primary px-4 py-2 text-white hover:bg-blue-800"
                to="/admin/signup"
              >
                Sign up
              </Link>
              <Link
                className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-50"
                to="/admin/login"
              >
                Log in
              </Link>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-6">
            <h2 className="text-xl font-semibold">I am a Test Taker</h2>
            <p className="mt-2 text-slate-600">
              Open your test setter's workspace link to sign up and take tests. Ask your school or
              company for the link.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
