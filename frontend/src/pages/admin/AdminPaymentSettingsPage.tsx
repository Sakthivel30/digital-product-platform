import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ImagePlus,
  Loader2,
  QrCode,
  Save,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { Alert, PageLoader } from '../../components/ui/Feedback';
import {
  Field,
  FormError,
  FormSuccess,
  Textarea,
  inputClass,
} from '../../components/ui/Form';
import { CopyButton } from '../../components/ui/CopyButton';
import { useToast } from '../../components/ui/Toast';
import { useAssetUrl } from '../../hooks/useAssetUrl';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../../services/api';
import { paymentSettingsService } from '../../services/payment-settings';
import { formatDateTime } from '../../utils/format';

const UPI_PATTERN = /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/;
const MAX_QR_MB = 5;

export function AdminPaymentSettingsPage() {
  useDocumentTitle('Payment settings');
  const { showToast } = useToast();
  const { data: settings, loading, error, reload, setData } = useAsyncData(
    () => paymentSettingsService.get(),
    [],
  );

  const [upiId, setUpiId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [uploadingQr, setUploadingQr] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const initialized = useRef(false);

  useEffect(() => {
    if (settings && !initialized.current) {
      setUpiId(settings.upiId);
      setInstructions(settings.paymentInstructions);
      initialized.current = true;
    }
  }, [settings]);

  const { url: qrUrl, loading: qrLoading } = useAssetUrl(settings?.qrCodeUrl ?? null, true);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);

    if (!UPI_PATTERN.test(upiId.trim())) {
      setFormError('Enter a valid UPI ID, for example yourname@bank.');
      return;
    }

    if (instructions.trim().length < 10) {
      setFormError('Payment instructions must be at least 10 characters.');
      return;
    }

    setSaving(true);

    try {
      const updated = await paymentSettingsService.update({
        upiId: upiId.trim(),
        paymentInstructions: instructions.trim(),
      });
      setData(updated);
      setUpiId(updated.upiId);
      setInstructions(updated.paymentInstructions);
      setSuccess('Payment settings saved.');
      showToast('Payment settings updated.', 'success');
    } catch (caught) {
      setFormError(getApiErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  const handleQrUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setQrError(null);

    if (!file.type.startsWith('image/')) {
      setQrError('Choose an image file for the QR code.');
      return;
    }

    if (file.size > MAX_QR_MB * 1024 * 1024) {
      setQrError(`QR image must be ${MAX_QR_MB} MB or smaller.`);
      return;
    }

    setUploadingQr(true);

    try {
      const updated = await paymentSettingsService.uploadQr(file);
      setData(updated);
      showToast('UPI QR code updated.', 'success');
    } catch (caught) {
      setQrError(getApiErrorMessage(caught));
    } finally {
      setUploadingQr(false);
    }
  };

  if (loading && !settings) {
    return <PageLoader label="Loading payment settings…" />;
  }

  if (error && !settings) {
    return (
      <div>
        <PageHeader eyebrow="Store settings" title="Payment settings" />
        <Alert tone="danger" title="Could not load payment settings" className="mt-6">
          <p>{error}</p>
          <button type="button" onClick={reload} className="mt-2 text-xs font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Store settings"
        title="Payment settings"
        description="Manage the UPI ID, QR code, and instructions customers see at checkout."
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-start">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-950">UPI details</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Customers pay directly to this UPI ID. Make sure it belongs to the store.
            </p>

            <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
              <FormError message={formError} />
              <FormSuccess message={success} />

              <Field
                label="Store UPI ID"
                htmlFor="settings-upi-id"
                hint="Format: name@bank. Double-check before saving."
                required
              >
                <div className="flex gap-2">
                  <input
                    id="settings-upi-id"
                    type="text"
                    required
                    value={upiId}
                    onChange={(event) => setUpiId(event.target.value)}
                    placeholder="yourname@upi"
                    className={`${inputClass} font-mono`}
                    maxLength={120}
                    autoComplete="off"
                  />
                  {upiId ? <CopyButton value={upiId} label="Copy" className="shrink-0 self-stretch" /> : null}
                </div>
              </Field>

              <Field
                label="Payment instructions"
                htmlFor="settings-instructions"
                hint="Shown on the payment page. Keep it short and precise."
                required
              >
                <Textarea
                  id="settings-instructions"
                  required
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  className="min-h-40"
                  maxLength={2000}
                  placeholder={'1. Scan the QR code.\n2. Pay the exact order amount.\n3. Copy the transaction ID.\n4. Submit it for verification.'}
                />
              </Field>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-[11px] text-slate-400">
                  Last updated {formatDateTime(settings?.updatedAt)}
                </p>
                <Button type="submit" loading={saving} icon={<Save className="size-4" aria-hidden="true" />}>
                  Save settings
                </Button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center gap-2">
              <QrCode className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-950">UPI QR code</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Upload a screenshot or image of the store's UPI QR. Customers must sign in to view it.
            </p>

            {qrError ? <Alert tone="danger" className="mt-4">{qrError}</Alert> : null}

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex size-36 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
                {qrLoading ? (
                  <Loader2 className="size-6 animate-spin text-slate-400" aria-hidden="true" />
                ) : qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="Store UPI QR code"
                    className="size-full rounded-2xl object-contain p-2"
                  />
                ) : (
                  <div className="px-3 text-center">
                    <ImagePlus className="mx-auto size-6 text-slate-400" aria-hidden="true" />
                    <p className="mt-1 text-[10px] text-slate-400">No QR uploaded</p>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                {settings?.isQrConfigured ? (
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    QR configured
                  </p>
                ) : (
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                    QR missing — customers can use the UPI ID instead
                  </p>
                )}

                <label
                  className={`mt-3 inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 ${
                    uploadingQr ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  {uploadingQr ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <UploadCloud className="size-3.5" aria-hidden="true" />
                  )}
                  {uploadingQr ? 'Uploading…' : settings?.isQrConfigured ? 'Replace QR image' : 'Upload QR image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={uploadingQr}
                    onChange={handleQrUpload}
                  />
                </label>

                <p className="mt-2 text-[11px] leading-5 text-slate-400">
                  PNG, JPG, or WebP up to {MAX_QR_MB} MB. The QR is served privately to signed-in
                  customers.
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Customer preview
            </p>
            <div className="mt-3 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <QrCode className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-900">Pay with UPI</p>
                <p className="text-[10px] text-slate-400">Scan · Pay · Submit reference</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-[96px_1fr] gap-3">
              <div className="flex aspect-square items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1.5">
                {qrUrl ? (
                  <img src={qrUrl} alt="UPI QR preview" className="size-full rounded-lg object-contain" />
                ) : (
                  <QrCode className="size-7 text-slate-300" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400">Store UPI ID</p>
                <p className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-800">
                  {upiId || 'Not configured'}
                </p>
                <p className="mt-2 text-[10px] leading-4 text-slate-500">
                  {instructions
                    ? instructions.split('\n').filter(Boolean).slice(0, 2).join(' ')
                    : 'Add payment instructions for your customers.'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <p className="text-[10px] leading-4 text-slate-500">
                After paying, customers submit a UPI reference. You approve or reject it from the
                Payments page.
              </p>
            </div>
          </section>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-[11px] leading-5 text-slate-500">
              Never ask customers for their UPI PIN or OTP. If a customer reports a rejected payment,
              verify the UTR in your own UPI app before changing anything.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
