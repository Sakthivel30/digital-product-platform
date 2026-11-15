import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileText,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ProductCard } from '../components/ProductCard';
import { ProductCover } from '../components/ProductCover';
import { buttonClasses } from '../components/ui/Button';
import { Alert, EmptyState } from '../components/ui/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { productService } from '../services/products';
import { formatCurrency } from '../utils/format';

const benefits = [
  {
    icon: BookOpen,
    title: 'Practical over theoretical',
    description: 'Every guide is a focused playbook with clear steps you can act on the same day.',
  },
  {
    icon: Smartphone,
    title: 'Pay how you already pay',
    description: 'Scan a UPI QR with GPay, PhonePe, Paytm, or any UPI app. No card, no payment gateway.',
  },
  {
    icon: BadgeCheck,
    title: 'Verified by a real person',
    description: 'The store owner checks every UPI transaction before unlocking your guide.',
  },
  {
    icon: LockKeyhole,
    title: 'Private by design',
    description: 'Paid PDFs live in private storage. Your access is tied to your account, not a public link.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Pick your guide',
    description: 'Browse the library and open a guide to see exactly what is included and what it costs.',
  },
  {
    number: '02',
    title: 'Scan, pay, submit',
    description: 'Pay the exact amount through UPI, then submit the transaction reference ID from your app.',
  },
  {
    number: '03',
    title: 'We verify it',
    description: 'The store owner checks the payment in their UPI account and approves or rejects it.',
  },
  {
    number: '04',
    title: 'Read in your library',
    description: 'Once approved, open the guide in your private online reader — on mobile, tablet, or desktop.',
  },
];

const faqs = [
  {
    question: 'How do I receive the guide after paying?',
    answer:
      'After you submit your UPI transaction ID, the store owner manually verifies the payment. When approved, the guide appears under My products in your dashboard with a secure Read PDF button.',
  },
  {
    question: 'How long does payment verification take?',
    answer:
      'Verification is manual. It usually happens shortly after you submit your reference ID, but timing depends on the store owner. You can check the live status from your dashboard at any time.',
  },
  {
    question: 'What happens if my payment is rejected?',
    answer:
      'Your payment and order are marked rejected, and PDF access stays locked. If you believe this is a mistake, contact support with your order number and transaction ID.',
  },
  {
    question: 'Do I need an OTP to buy?',
    answer:
      'No. Create an account with your name, email, and password. Your UPI app handles authentication when you make the payment.',
  },
  {
    question: 'Can I download the PDF?',
    answer:
      'Yes. Once your payment is approved and access is active, the secure reader lets you read the guide online and download it from your library.',
  },
  {
    question: 'Is the PDF available through a public link?',
    answer:
      'No. Paid PDFs are stored privately and streamed only after the server confirms you are signed in and have active access. Frontend pages never contain the PDF file.',
  },
];

export function HomePage() {
  useDocumentTitle();
  const { data: products, loading, error, reload } = useAsyncData(() => productService.list(), []);
  const featured = products?.slice(0, 3) ?? [];
  const spotlight = featured[0] ?? null;

  return (
    <>
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <div className="absolute inset-0 bg-dot-grid" aria-hidden="true" />
        <div
          className="absolute -top-32 right-[-8rem] size-[30rem] rounded-full bg-brand-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-[-14rem] left-[-10rem] size-[28rem] rounded-full bg-emerald-400/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-200">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Practical PDF guides · Verified UPI checkout
            </span>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Guides that give you a <span className="text-brand-300">next step</span>, not just information.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-white/60 sm:text-lg">
              Focused digital playbooks on making money, building skills, and shipping your next idea.
              Pay with UPI, get verified by a real person, and read securely from your own library.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/products" className={buttonClasses('primary', 'lg')}>
                Browse the library
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className={buttonClasses('outline', 'lg', 'border-white/15 bg-white/5 text-white hover:border-white/25 hover:bg-white/10')}
              >
                See how it works
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/55">
              <li className="inline-flex items-center gap-2">
                <CheckCircle2 className="size-4 text-brand-400" aria-hidden="true" />
                One-time payment
              </li>
              <li className="inline-flex items-center gap-2">
                <CheckCircle2 className="size-4 text-brand-400" aria-hidden="true" />
                Lifetime access
              </li>
              <li className="inline-flex items-center gap-2">
                <CheckCircle2 className="size-4 text-brand-400" aria-hidden="true" />
                Private reader
              </li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-up lg:ml-auto">
            <div
              className="absolute inset-x-6 top-6 h-full rotate-3 rounded-[2rem] border border-white/10 bg-white/5"
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-3 top-3 h-full -rotate-2 rounded-[2rem] border border-white/10 bg-white/[0.07]"
              aria-hidden="true"
            />

            <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.06] p-3 shadow-2xl backdrop-blur-sm">
              <div className="rounded-[1.5rem] bg-white p-4 shadow-soft">
                {spotlight ? (
                  <Link to={`/products/${spotlight.id}`} className="group block">
                    <ProductCover
                      name={spotlight.name}
                      src={spotlight.coverImageUrl}
                      className="aspect-[4/3] rounded-2xl"
                      priority
                    />
                    <div className="flex items-center justify-between gap-4 px-1 pb-1 pt-4">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-700">
                          Featured guide
                        </p>
                        <p className="mt-1 truncate font-display text-base font-semibold text-slate-950 group-hover:text-brand-800">
                          {spotlight.name}
                        </p>
                      </div>
                      <p className="shrink-0 text-lg font-semibold text-slate-950">
                        {formatCurrency(spotlight.price)}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <div className="flex aspect-[4/3] flex-col justify-between rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 p-5 text-white">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/55">
                        PageVault library
                      </span>
                      <BrandLogo dark />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
                        New guides coming
                      </p>
                      <p className="mt-2 font-display text-2xl font-semibold leading-snug">
                        A growing shelf of practical playbooks.
                      </p>
                      <p className="mt-3 text-xs leading-5 text-white/60">
                        Check back soon — the first guides are being prepared.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
                    <LockKeyhole className="size-3.5 text-brand-600" aria-hidden="true" />
                    Secure PDF delivery
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    UPI verified
                  </span>
                </div>
              </div>
            </div>

            <div className="absolute -left-4 top-1/2 hidden -translate-y-1/2 rounded-2xl border border-white/10 bg-ink-900/90 px-3.5 py-3 shadow-xl backdrop-blur sm:block">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand-500/15 text-brand-300">
                  <QrCode className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                    Payment
                  </p>
                  <p className="text-xs font-semibold text-white">Scan · Pay · Submit</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-slate-200 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { label: 'Curated guides', detail: 'Focused, practical PDFs' },
            { label: 'UPI checkout', detail: 'GPay, PhonePe, Paytm' },
            { label: 'Manual review', detail: 'Real person verification' },
            { label: 'Private access', detail: 'No public PDF links' },
          ].map((item) => (
            <div key={item.label} className="bg-white px-2 py-5 text-center sm:px-4">
              <p className="text-sm font-semibold text-slate-900">{item.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
              The library
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Featured guides
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
              Short, structured, and made to be used. Pick a guide and start with the first step today.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-700 transition hover:text-brand-800 sm:self-auto"
          >
            View all guides
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10">
          {error ? (
            <Alert tone="danger" title="Could not load the library">
              <p>{error}</p>
              <button
                type="button"
                onClick={reload}
                className="mt-2 text-xs font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </Alert>
          ) : loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="rounded-3xl border border-slate-200 bg-white p-3">
                  <div className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-100" />
                  <div className="space-y-3 px-2 py-4">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : featured.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Fresh guides are on the way"
              description="The store owner is preparing the first guides. Check back soon, or create an account to be ready when they publish."
              action={
                <Link to="/register" className={buttonClasses('primary', 'md')}>
                  Create an account
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index === 0} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-slate-50 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
              Why PageVault
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Built for people who would rather do than scroll.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              No bloated courses, no subscription traps, no auto-renewals. Just a guide, a payment you
              control, and a secure place to read it.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-soft"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <benefit.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-slate-950">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              From checkout to your library in four steps.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Payment is never marked successful just because a transaction ID was entered. A human
              checks it first — that is how your access stays secure.
            </p>
          </div>

          <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.number} className="relative rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-semibold text-brand-700">{step.number}</span>
                  {index < steps.length - 1 ? (
                    <ArrowRight className="hidden size-4 text-slate-300 lg:block" aria-hidden="true" />
                  ) : null}
                </div>
                <h3 className="mt-6 text-base font-semibold text-slate-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{step.description}</p>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-white text-amber-700 ring-1 ring-inset ring-amber-200">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-amber-950">Manual verification keeps it honest.</p>
                <p className="text-xs leading-5 text-amber-800">
                  Access unlocks after the store owner approves your UPI payment.
                </p>
              </div>
            </div>
            <Link to="/products" className={buttonClasses('primary', 'sm')}>
              Find a guide
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-16 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">FAQ</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Questions, answered.
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-slate-200 bg-white px-5 py-4 open:border-brand-200 open:shadow-xs"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <ChevronDown
                    className="size-4 shrink-0 text-slate-400 transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-sm leading-6 text-slate-500">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-ink-950 py-16 text-white lg:py-20">
        <div className="absolute inset-0 bg-dot-grid" aria-hidden="true" />
        <div className="absolute -right-20 top-0 size-72 rounded-full bg-brand-500/15 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
          <span className="flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-brand-300">
            <FileText className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Your next chapter starts with one guide.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
            Browse the library, pay with UPI, and read securely once your payment is verified.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/products" className={buttonClasses('primary', 'lg')}>
              Browse guides
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/register"
              className={buttonClasses('outline', 'lg', 'border-white/15 bg-white/5 text-white hover:border-white/25 hover:bg-white/10')}
            >
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
