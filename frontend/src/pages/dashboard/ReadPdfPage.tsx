import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  FileText,
  LockKeyhole,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { buttonClasses } from '../../components/ui/Button';
import { PageLoader } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../../services/api';
import { productService } from '../../services/products';
import type { AccessCheck } from '../../types';

export function ReadPdfPage() {
  const { productId } = useParams<{ productId: string }>();
  const [access, setAccess] = useState<AccessCheck | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [stage, setStage] = useState('Checking access…');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useDocumentTitle(access?.productName ? `Reading ${access.productName}` : 'Secure reader');

  useEffect(() => {
    if (!productId) {
      setError('This reader link is missing a guide.');
      setLoading(false);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    setLoading(true);
    setError(null);
    setPdfUrl(null);
    setAccess(null);
    setStage('Checking access…');

    const load = async () => {
      try {
        const accessResult = await productService.checkAccess(productId);
        if (!active) return;
        setAccess(accessResult);

        if (!accessResult.hasAccess) {
          setError(
            accessResult.accessStatus === 'Revoked'
              ? 'Your access to this guide has been revoked. If you think this is a mistake, contact support with your order number.'
              : 'You do not have active access to this guide. Complete a purchase and wait for payment approval.',
          );
          return;
        }

        setStage('Loading your PDF…');
        const blob = await productService.getPdfBlob(productId);
        if (!active) return;

        objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        setPdfUrl(objectUrl);
      } catch (caught) {
        if (active) setError(getApiErrorMessage(caught));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [productId, attempt]);

  const fileName = access?.productName
    ? `${access.productName.replace(/[^\w\s-]/g, '').trim() || 'guide'}.pdf`
    : 'guide.pdf';

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <PageLoader label={stage} />
        <p className="mx-auto mt-2 max-w-sm text-center text-[11px] leading-5 text-slate-400">
          Your access is verified on the server before the PDF is fetched. The file itself is never
          exposed through a public URL.
        </p>
      </div>
    );
  }

  if (error || !pdfUrl) {
    return (
      <div>
        <Link
          to="/dashboard/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to my products
        </Link>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <LockKeyhole className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-950">Reader locked</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {error ?? 'This guide could not be opened right now.'}
          </p>

          {access ? (
            <div className="mt-4 flex justify-center">
              <StatusBadge status={access.accessStatus} />
            </div>
          ) : null}

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/dashboard/orders" className={buttonClasses('primary', 'md')}>
              View my orders
            </Link>
            <button
              type="button"
              onClick={() => setAttempt((current) => current + 1)}
              className={buttonClasses('outline', 'md')}
            >
              Try again
            </button>
            <Link to="/dashboard/products" className={buttonClasses('ghost', 'md')}>
              My library
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            to="/dashboard/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to my products
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
              {access?.productName ?? 'Your guide'}
            </h1>
            <StatusBadge status={access?.accessStatus ?? 'Active'} />
          </div>
          <p className="mt-1 text-xs text-slate-500">Secure online reader · Private to your account</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={pdfUrl}
            download={fileName}
            className={buttonClasses('primary', 'md')}
          >
            <Download className="size-4" aria-hidden="true" />
            Download PDF
          </a>
          <button
            type="button"
            onClick={() => window.open(pdfUrl, '_blank', 'noopener,noreferrer')}
            className={buttonClasses('outline', 'md')}
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
            Open in new tab
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="size-3.5 text-slate-400" aria-hidden="true" />
          PDF
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-emerald-500" aria-hidden="true" />
          Access verified
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole className="size-3.5 text-slate-400" aria-hidden="true" />
          Session-only file link
        </span>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs">
        <iframe
          title={`${access?.productName ?? 'Guide'} PDF`}
          src={`${pdfUrl}#toolbar=1&navpanes=0&view=FitH`}
          className="h-[78vh] min-h-[560px] w-full bg-white"
        >
          <div className="p-6 text-center">
            <p className="text-sm text-slate-600">
              Your browser cannot display PDFs inline.{' '}
              <a href={pdfUrl} download={fileName} className="font-semibold text-brand-700 underline">
                Download the guide
              </a>{' '}
              to read it.
            </p>
          </div>
        </iframe>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p className="text-[11px] leading-5 text-slate-500">
          This reader link is temporary and tied to your session. Downloading or sharing the file
          breaks the private delivery model — please keep it for personal use only.
        </p>
      </div>
    </div>
  );
}
