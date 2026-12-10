// first page for everyone
import { Link } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <Link
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            to="/admin/login"
          >
            Log in
          </Link>
          <Link
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            to="/admin/signup"
          >
            Get started
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 text-center sm:pt-20">
          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-primary">
            Computer-based testing, simplified
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-6xl">
            Run exams online without the chaos.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-500">
            TestHub gives every test setter a private workspace to build tests, take them on any
            device, and grade results.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              className="rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white shadow-sm hover:bg-blue-800"
              to="/admin/signup"
            >
              Create a workspace
            </Link>
            <Link
              className="rounded-xl border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              to="/admin/login"
            >
              I already have an account
            </Link>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-6 px-6 pb-20 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-8">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              For test setters
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              Build and grade in one place
            </h2>
            <p className="mt-3 text-slate-500">
              Create objective and theory tests, publish with a time limit, and review every
              result.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li>Timed tests that resume after a refresh</li>
              <li>Automatic marking for objective questions</li>
              <li>Manual grading for theory answers</li>
            </ul>
            <Link
              className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
              to="/admin/signup"
            >
              Set up your workspace
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              For test takers
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">
              Take tests with confidence
            </h2>
            <p className="mt-3 text-slate-500">
              Open your test setter's workspace link, sign up, and take timed tests from any
              device.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li>Answers saved automatically</li>
              <li>A clear countdown timer</li>
              <li>Results when your setter releases them</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-400">
        Powered by TestHub
      </footer>
    </div>
  );
}
