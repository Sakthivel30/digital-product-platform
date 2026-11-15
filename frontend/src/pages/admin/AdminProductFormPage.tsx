import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Loader2,
  Save,
  UploadCloud,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { ProductCover } from '../../components/ProductCover';
import { Button, buttonClasses } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, PageLoader } from '../../components/ui/Feedback';
import { Field, FormError, Textarea, inputClass } from '../../components/ui/Form';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/admin';
import { getApiErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/format';

const MAX_PDF_MB = 30;
const MAX_IMAGE_MB = 5;

export function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  useDocumentTitle(id ? 'Edit product' : 'New product');

  const { data: product, loading, error, reload, setData } = useAsyncData(
    () => (id ? adminService.getProduct(id) : Promise.resolve(null)),
    [id],
  );

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [whatsIncluded, setWhatsIncluded] = useState('');
  const [benefits, setBenefits] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [publishLoading, setPublishLoading] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const initializedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!id) {
      if (initializedFor.current !== 'new') {
        setName('');
        setDescription('');
        setPrice('');
        setWhatsIncluded('');
        setBenefits('');
        initializedFor.current = 'new';
      }
      return;
    }

    if (product && product.id === id && initializedFor.current !== id) {
      setName(product.name);
      setDescription(product.description);
      setPrice(String(product.price));
      setWhatsIncluded(product.whatsIncluded);
      setBenefits(product.benefits);
      initializedFor.current = id;
    }
  }, [id, product]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }

    if (description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 1 || numericPrice > 1_000_000) {
      setFormError('Price must be between ₹1 and ₹10,00,000.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        price: numericPrice,
        whatsIncluded: whatsIncluded.trim(),
        benefits: benefits.trim(),
      };

      if (!id) {
        const created = await adminService.createProduct(payload);
        showToast('Product created. Upload a PDF before publishing.', 'success');
        navigate(`/admin/products/${created.id}/edit`, { replace: true });
        return;
      }

      const updated = await adminService.updateProduct(id, payload);
      setData(updated);
      setName(updated.name);
      setDescription(updated.description);
      setPrice(String(updated.price));
      setWhatsIncluded(updated.whatsIncluded);
      setBenefits(updated.benefits);
      showToast('Product details saved.', 'success');
    } catch (caught) {
      setFormError(getApiErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  const handlePdfUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !id) return;

    setFileError(null);

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setFileError('Choose a PDF file.');
      return;
    }

    if (file.size > MAX_PDF_MB * 1024 * 1024) {
      setFileError(`PDF must be ${MAX_PDF_MB} MB or smaller.`);
      return;
    }

    setUploadingPdf(true);

    try {
      const updated = await adminService.uploadPdf(id, file);
      setData(updated);
      showToast('PDF uploaded. You can publish when the details look right.', 'success');
    } catch (caught) {
      setFileError(getApiErrorMessage(caught));
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !id) return;

    setFileError(null);

    if (!file.type.startsWith('image/')) {
      setFileError('Choose an image file for the cover.');
      return;
    }

    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setFileError(`Cover image must be ${MAX_IMAGE_MB} MB or smaller.`);
      return;
    }

    setUploadingCover(true);

    try {
      const updated = await adminService.uploadCover(id, file);
      setData(updated);
      showToast('Cover image updated.', 'success');
    } catch (caught) {
      setFileError(getApiErrorMessage(caught));
    } finally {
      setUploadingCover(false);
    }
  };

  const handlePublishToggle = async () => {
    if (!id || !product) return;
    setPublishLoading(true);
    setFileError(null);

    try {
      const updated =
        product.status === 'Published'
          ? await adminService.unpublishProduct(id)
          : await adminService.publishProduct(id);
      setData(updated);
      showToast(
        updated.status === 'Published' ? 'Product is now live.' : 'Product moved to drafts.',
        'success',
      );
    } catch (caught) {
      setFileError(getApiErrorMessage(caught));
    } finally {
      setPublishLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!id) return;
    setArchiving(true);
    setFileError(null);

    try {
      await adminService.archiveProduct(id);
      showToast('Product archived.', 'success');
      navigate('/admin/products');
    } catch (caught) {
      setFileError(getApiErrorMessage(caught));
    } finally {
      setArchiving(false);
      setArchiveOpen(false);
    }
  };

  if (id && loading && !product) {
    return <PageLoader label="Loading product…" />;
  }

  if (id && error && !product) {
    return (
      <div>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to products
        </Link>
        <Alert tone="danger" title="Could not load this product" className="mt-4">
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
      <Link
        to="/admin/products"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to products
      </Link>

      <div className="mt-3">
        <PageHeader
          eyebrow="Catalog"
          title={id ? 'Edit product' : 'New product'}
          description={
            id
              ? 'Update the storefront details, manage the private PDF, and control publishing.'
              : 'Start with the storefront details. You can upload the PDF and cover after saving.'
          }
          actions={
            id && product ? (
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={product.status} />
                {product.status === 'Published' ? (
                  <a
                    href={`/products/${product.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClasses('outline', 'md')}
                  >
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    View page
                  </a>
                ) : null}
                {product.status !== 'Archived' ? (
                  <Button
                    variant={product.status === 'Published' ? 'outline' : 'success'}
                    onClick={handlePublishToggle}
                    loading={publishLoading}
                    disabled={product.status !== 'Published' && !product.hasPdf}
                    title={
                      product.status !== 'Published' && !product.hasPdf
                        ? 'Upload the PDF before publishing'
                        : undefined
                    }
                    icon={
                      product.status === 'Published' ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )
                    }
                  >
                    {product.status === 'Published' ? 'Unpublish' : 'Publish'}
                  </Button>
                ) : null}
              </div>
            ) : undefined
          }
        />
      </div>

      {fileError ? (
        <Alert tone="danger" className="mt-5">
          {fileError}
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr] xl:items-start">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-sm font-semibold text-slate-950">Storefront details</h2>
            <p className="mt-1 text-xs text-slate-500">
              This is what customers see on the product page. Price is in Indian rupees.
            </p>

            <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
              <FormError message={formError} />

              <Field label="Product name" htmlFor="product-name" required>
                <input
                  id="product-name"
                  type="text"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. The 30-Day Focus Reset"
                  className={inputClass}
                  maxLength={200}
                />
              </Field>

              <Field
                label="Description"
                htmlFor="product-description"
                hint="Shown at the top of the product page. 10-5000 characters."
                required
              >
                <Textarea
                  id="product-description"
                  required
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What is this guide, who is it for, and what will the reader walk away with?"
                  className="min-h-32"
                  maxLength={5000}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Price (INR)" htmlFor="product-price" required>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                      ₹
                    </span>
                    <input
                      id="product-price"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      max="1000000"
                      step="1"
                      required
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="499"
                      className={`${inputClass} pl-8`}
                    />
                  </div>
                </Field>

                <div className="flex items-end">
                  <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                    Customers see {price && Number(price) > 0 ? formatCurrency(Number(price)) : 'the price'} on the
                    storefront.
                  </p>
                </div>
              </div>

              <Field
                label="What's included"
                htmlFor="product-included"
                hint="One item per line. Shown as a checklist on the product page."
              >
                <Textarea
                  id="product-included"
                  value={whatsIncluded}
                  onChange={(event) => setWhatsIncluded(event.target.value)}
                  placeholder={'A 40-page PDF guide\nStep-by-step worksheets\nA 30-day action plan'}
                  className="min-h-28"
                  maxLength={4000}
                />
              </Field>

              <Field
                label="Benefits"
                htmlFor="product-benefits"
                hint="One benefit per line. Shown as supporting points."
              >
                <Textarea
                  id="product-benefits"
                  value={benefits}
                  onChange={(event) => setBenefits(event.target.value)}
                  placeholder={'Clear daily priorities\nLess decision fatigue\nA repeatable weekly system'}
                  className="min-h-28"
                  maxLength={4000}
                />
              </Field>

              <div className="flex flex-col gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
                <Link to="/admin/products" className={buttonClasses('outline', 'md')}>
                  Cancel
                </Link>
                <Button type="submit" loading={saving} icon={<Save className="size-4" aria-hidden="true" />}>
                  {id ? 'Save details' : 'Create product'}
                </Button>
              </div>
            </form>
          </section>

          {id ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-sm font-semibold text-slate-950">Product files</h2>
              <p className="mt-1 text-xs text-slate-500">
                Files are stored privately. Only customers with active access can stream the PDF.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <FileText className="size-4" aria-hidden="true" />
                    </span>
                    {product?.hasPdf ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Uploaded
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-amber-600">Required</span>
                    )}
                  </div>
                  <h3 className="mt-3 text-xs font-semibold text-slate-900">Guide PDF</h3>
                  <p className="mt-1 text-[11px] leading-5 text-slate-500">
                    PDF only, up to {MAX_PDF_MB} MB. Replacing it keeps existing access working.
                  </p>

                  <label
                    className={`mt-3 flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 ${
                      uploadingPdf ? 'pointer-events-none opacity-60' : ''
                    }`}
                  >
                    {uploadingPdf ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <UploadCloud className="size-3.5" aria-hidden="true" />
                    )}
                    {uploadingPdf ? 'Uploading…' : product?.hasPdf ? 'Replace PDF' : 'Upload PDF'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="sr-only"
                      disabled={uploadingPdf}
                      onChange={handlePdfUpload}
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <ImagePlus className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">Optional</span>
                  </div>
                  <h3 className="mt-3 text-xs font-semibold text-slate-900">Cover image</h3>
                  <p className="mt-1 text-[11px] leading-5 text-slate-500">
                    JPG, PNG, or WebP up to {MAX_IMAGE_MB} MB. A styled placeholder is used until you
                    upload one.
                  </p>

                  <label
                    className={`mt-3 flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 ${
                      uploadingCover ? 'pointer-events-none opacity-60' : ''
                    }`}
                  >
                    {uploadingCover ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <UploadCloud className="size-3.5" aria-hidden="true" />
                    )}
                    {uploadingCover ? 'Uploading…' : product?.coverImageUrl ? 'Replace cover' : 'Upload cover'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadingCover}
                      onChange={handleCoverUpload}
                    />
                  </label>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-3">
                <BookOpen className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
                <p className="text-[11px] leading-5 text-slate-500">
                  {product?.hasPdf
                    ? product.status === 'Published'
                      ? 'This guide is published and readable by customers with active access.'
                      : 'PDF is ready. Publish the product when the storefront details are final.'
                    : 'Upload the PDF before publishing. A product cannot go live without a private PDF.'}
                </p>
              </div>
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <UploadCloud className="mx-auto size-6 text-slate-400" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-slate-900">Files come next</h2>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                Create the product first, then upload the PDF and cover from its edit page.
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24">
          {id && product ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-950">Preview</h2>
              <div className="mt-4">
                <ProductCover
                  name={name || product.name}
                  src={product.coverImageUrl}
                  className="aspect-[4/5] w-full rounded-2xl"
                  authenticated
                />
                <div className="mt-3">
                  <p className="line-clamp-2 font-display text-sm font-semibold text-slate-950">
                    {name || product.name}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {price && Number(price) > 0 ? formatCurrency(Number(price)) : 'Not priced'}
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          {id && product?.status !== 'Archived' ? (
            <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs">
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-rose-800">
                <Archive className="size-4" aria-hidden="true" />
                Danger zone
              </h2>
              <p className="mt-1.5 text-[11px] leading-5 text-slate-500">
                Archiving hides the product permanently and blocks publishing. Customers who already
                own the guide keep their access.
              </p>
              <Button
                variant="danger"
                size="sm"
                className="mt-4 w-full"
                onClick={() => setArchiveOpen(true)}
              >
                Archive product
              </Button>
            </section>
          ) : null}

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-[11px] leading-5 text-slate-500">
              Changes to price or details do not affect existing orders; past payments remain tied to
              the amount at checkout.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={archiveOpen}
        title="Archive this product?"
        description={
          product
            ? `"${product.name}" will be hidden from the store and cannot be published again.`
            : undefined
        }
        confirmLabel="Archive product"
        tone="danger"
        loading={archiving}
        onConfirm={handleArchive}
        onCancel={() => {
          if (!archiving) setArchiveOpen(false);
        }}
      />
    </div>
  );
}
