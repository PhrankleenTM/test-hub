// first page for everyone
import { Link } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRightIcon,
  CameraIcon,
  ChartIcon,
  CheckIcon,
  ClockIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
} from '../../components/ui/icons';

const features = [
  {
    icon: ClockIcon,
    title: 'Timed tests that survive a refresh',
    text: 'The server keeps the deadline, so answers and time are restored after a lost connection.',
  },
  {
    icon: ShieldIcon,
    title: 'Proctoring when you need it',
    text: 'Browser checks, or full camera monitoring with snapshots for human review.',
  },
  {
    icon: ChartIcon,
    title: 'Results you can read',
    text: 'Automatic objective marking, manual theory grading, analytics and certificates.',
  },
  {
    icon: UsersIcon,
    title: 'One account, many workspaces',
    text: 'Run tests for several institutions from a single login and switch in one click.',
  },
];

const steps = [
  { title: 'Create a workspace', text: 'Set up your institution and share its link.' },
  { title: 'Build your test', text: 'Five question types, images, a bank and timed attempts.' },
  { title: 'Invite and grade', text: 'Take the test, then mark, analyse and certify.' },
];

export function LandingPage() {
  const { user } = useAuth();
  const home = user
    ? user.workspaceId
      ? user.role === 'test_taker'
        ? '/taker'
        : '/admin'
      : '/account'
    : '/login';

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                  to="/account"
                >
                  Account
                </Link>
                <Link
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                  to={home}
                >
                  Go to dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                  to="/login"
                >
                  Log in
                </Link>
                <Link
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                  to="/admin/signup"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-blue-50 via-white to-white" />
          <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pt-24">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div className="animate-fade-up">
                <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-primary">
                  <SparklesIcon className="h-3.5 w-3.5" />
                  Computer-based testing, simplified
                </span>
                <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                  Exams online,
                  <br />
                  without the chaos.
                </h1>
                <p className="mt-5 max-w-lg text-lg text-slate-600">
                  Build tests, invite your team, take them on any device, and grade with
                  confidence.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-800"
                    to="/admin/signup"
                  >
                    Create a workspace
                    <ArrowRightIcon />
                  </Link>
                  <a
                    className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    href="#how-it-works"
                  >
                    See how it works
                  </a>
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-500">
                  <CheckIcon className="h-4 w-4 text-green-600" />
                  Free to try. No card needed.
                </p>
              </div>

              <div className="animate-fade-up [animation-delay:120ms]">
                <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-200/60">
                  <div className="flex items-center gap-1.5 px-2 py-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-800">Physics Midterm</span>
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                        23:45 left
                      </span>
                    </div>
                    <div className="mt-3 rounded-lg bg-white p-4 text-sm shadow-sm">
                      <p className="text-xs text-slate-500">Question 4 of 20</p>
                      <p className="mt-1 font-medium text-slate-900">Which unit measures force?</p>
                      <div className="mt-3 space-y-1.5">
                        <div className="rounded-lg border border-primary bg-blue-50 px-3 py-1.5 text-xs text-primary">
                          Newton
                        </div>
                        <div className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                          Joule
                        </div>
                        <div className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600">
                          Watt
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                      <span>Saved automatically</span>
                      <span className="rounded-md bg-primary px-2.5 py-1 text-white">Next</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-6 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-primary">
                  <feature.icon />
                </span>
                <h3 className="mt-3 font-medium text-slate-900">{feature.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-center text-3xl font-semibold tracking-tight">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-8 py-14 text-center text-white">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
            <h2 className="relative text-3xl font-semibold tracking-tight">
              Ready to run your first test?
            </h2>
            <p className="relative mx-auto mt-3 max-w-lg text-slate-300">
              Create a workspace, share the link, and let your takers sign up. It takes minutes.
            </p>
            <Link
              className="relative mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-medium text-slate-900 transition hover:bg-slate-100"
              to="/admin/signup"
            >
              Get started free
              <ArrowRightIcon />
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-7">
              <CameraIcon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">For test setters</h3>
              <p className="mt-1 text-sm text-slate-500">
                Build tests, manage a team, grade answers and review proctoring in one place.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-7">
              <CheckIcon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">For test takers</h3>
              <p className="mt-1 text-sm text-slate-500">
                Open your test setter's link, sign up once, and take timed tests from any device.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-400">
        Powered by TestHub
      </footer>
    </div>
  );
}
