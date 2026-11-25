'use client';

import { ArrowLeft, Check, ChevronRight, Download, FileCheck2, RotateCcw, ShieldCheck } from 'lucide-react';
import { ChangeEvent, PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { downloadSignedLetter, fetchPublicContract, submitSignature, type Contract } from '@/lib/api';

const MAX_IMAGE_FILE_SIZE = 2 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read the selected image.'));
    };
    reader.onerror = () => reject(new Error('Unable to read the selected image.'));
    reader.readAsDataURL(file);
  });
}

export default function SigningPage({ params }: { params: Promise<{ token: string }> }) {
  const [token, setToken] = useState('');
  const [contract, setContract] = useState<Contract | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureUpload, setSignatureUpload] = useState('');
  const [cnicFrontUpload, setCnicFrontUpload] = useState('');
  const [cnicBackUpload, setCnicBackUpload] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    let active = true;
    void params.then(({ token: routeToken }) => {
      setToken(routeToken);
      void fetchPublicContract(routeToken)
        .then((result) => {
          if (active) {
            setContract(result);
            setSubmitted(result.status === 'signed');
          }
        })
        .catch((caught: unknown) => {
          if (active) setError(caught instanceof Error ? caught.message : 'Unable to load this contract.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => {
      active = false;
    };
  }, [params]);

  const pointFromEvent = useCallback((event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }, []);

  function startDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (submitted || submitting) return;
    event.preventDefault();
    setSignatureUpload('');
    const canvas = canvasRef.current;
    const point = pointFromEvent(event);
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !point) return;
    canvas.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(point.x, point.y);
    drawingRef.current = true;
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    const context = canvasRef.current?.getContext('2d');
    if (!context || !point) return;
    context.lineTo(point.x, point.y);
    context.strokeStyle = '#7510a8';
    context.lineWidth = 2.8;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke();
    setHasSignature(true);
  }

  function stopDrawing() {
    drawingRef.current = false;
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    setSignatureUpload('');
  }

  async function handleImageUpload(
    event: ChangeEvent<HTMLInputElement>,
    setImage: (dataUrl: string) => void,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_FILE_SIZE) {
      setError('Each image must be 2 MB or smaller.');
      return;
    }

    try {
      setImage(await readImageFile(file));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to read the selected image.');
    }
  }

  async function handleSubmit() {
    const signatureDataUrl =
      signatureUpload ||
      (hasSignature ? canvasRef.current?.toDataURL('image/png') : undefined);
    if (!cnicFrontUpload || !cnicBackUpload || !signatureDataUrl) {
      setError('Upload both sides of your CNIC and draw or upload your signature.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await submitSignature(token, {
        signatureDataUrl,
        cnicFrontDataUrl: cnicFrontUpload,
        cnicBackDataUrl: cnicBackUpload,
      });
      setSubmitted(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit your signature.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDownload() {
    try {
      setError('');
      const blob = await downloadSignedLetter(token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'internship-letter-signed.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to download the signed letter.');
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[68px] max-w-[1000px] items-center justify-between px-5 sm:px-8">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/logo.jpeg" alt="Soft Motive" className="h-9 w-auto" />
          </a>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500"><ShieldCheck className="h-4 w-4 text-[#7510a8]" /> Secure signing</span>
        </div>
      </header>

      <main className="mx-auto max-w-[760px] px-4 py-8 sm:px-8 sm:py-12">
        <div className="mb-6 flex items-center gap-2 text-xs text-slate-400">
          <span>Documents</span><ChevronRight className="h-3 w-3" /><span className="font-medium text-slate-600">Review &amp; sign</span>
        </div>

        {loading ? (
          <Card className="space-y-6 p-5 sm:p-8" role="status" aria-label="Loading your contract">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
              <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
            <div className="space-y-4 py-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-3/5" />
              <div className="space-y-3 pt-4">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-36 w-full rounded-lg" />
              <Skeleton className="ml-auto h-10 w-36 rounded-lg" />
            </div>
          </Card>
        ) : error && !contract ? (
          <Card className="p-8 text-center sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">!</div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">This link is unavailable</h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <p className="mt-4 text-xs text-slate-400">Ask the sender for a new signing link if you think this is a mistake.</p>
          </Card>
        ) : submitted ? (
          <Card className="p-8 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-purple-50 text-[#7510a8]"><Check className="h-7 w-7" /></div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">You&apos;re all set</h1>
            <p className="mt-2 text-sm text-slate-500">
              {contract?.status === 'signed' && !hasSignature
                ? 'This contract has already been signed. No further submission is allowed.'
                : 'Your signature has been submitted successfully.'}
            </p>
            <div className="mx-auto mt-6 max-w-sm rounded-lg bg-slate-50 px-4 py-3 text-left">
              <p className="text-xs text-slate-400">Contract</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">{contract?.title}</p>
            </div>
            <Button className="mt-6 w-full sm:w-auto" onClick={() => void handleDownload()}>
              <Download className="h-4 w-4" />
              Download signed internship letter
            </Button>
            {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
          </Card>
        ) : contract ? (
          <>
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7510a8]">Action required</p>
              <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.035em] text-slate-900 sm:text-[32px]">
                Review and sign your contract
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Hi {contract.recipientName}, please review the agreement below before signing.
              </p>
            </div>

            <Card className="overflow-hidden">
              <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-[#7510a8]"><FileCheck2 className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold text-slate-900">{contract.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-400">Prepared for {contract.recipientName}</p>
                </div>
                <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600 sm:inline">AGREEMENT</span>
              </div>
              <div className="max-h-[440px] overflow-y-auto bg-[#fbfcfe] px-5 py-6 sm:px-10 sm:py-9">
                <div className="mx-auto max-w-[580px]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Agreement</p>
                  <h3 className="mt-2 text-xl font-bold tracking-tight text-slate-900">{contract.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">Prepared for {contract.recipientName}</p>
                  <div className="prose prose-sm mt-7 max-w-none whitespace-pre-wrap break-words text-[13px] leading-7 text-slate-600">
                    {contract.content}
                  </div>
                  <div className="mt-8 border-t border-slate-200 pt-4 text-[10px] text-slate-400">Please read the entire agreement before signing.</div>
                </div>
              </div>
            </Card>

            <Card className="mt-5 p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Your signature</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-500">Draw below or upload an image of your signature.</p>
                </div>
                <Button type="button" variant="ghost" size="sm" className="h-8 text-xs text-slate-500" onClick={clearSignature} disabled={(!hasSignature && !signatureUpload) || submitting}>
                  <RotateCcw className="h-3.5 w-3.5" /> Clear
                </Button>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-dashed border-slate-300 bg-white">
                <canvas
                  ref={canvasRef}
                  width={1200}
                  height={260}
                  aria-label="Signature drawing area"
                  className="block h-[150px] w-full touch-none cursor-crosshair sm:h-[170px]"
                  onPointerDown={startDrawing}
                  onPointerMove={draw}
                  onPointerUp={stopDrawing}
                  onPointerCancel={stopDrawing}
                  onPointerLeave={stopDrawing}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <span>{signatureUpload ? 'Uploaded signature selected' : 'Draw your signature in the box'}</span>
                <label className="cursor-pointer font-semibold text-[#7510a8]">
                  Upload signature image
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={submitting}
                    onChange={(event) => {
                      void handleImageUpload(event, (image) => {
                        clearSignature();
                        setSignatureUpload(image);
                      });
                    }}
                  />
                </label>
              </div>
              {signatureUpload && (
                <img
                  src={signatureUpload}
                  alt="Uploaded signature preview"
                  className="mt-3 max-h-24 max-w-full rounded border border-slate-200 bg-white object-contain p-2"
                />
              )}

              <div className="mt-7 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-900">Identity verification</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Upload clear images of the front and back of your CNIC. JPG, PNG, or WebP; up to 2 MB each.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    { label: 'CNIC front', image: cnicFrontUpload, setImage: setCnicFrontUpload },
                    { label: 'CNIC back', image: cnicBackUpload, setImage: setCnicBackUpload },
                  ].map(({ label, image, setImage }) => (
                    <label
                      className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center hover:border-[#7510a8]"
                      key={label}
                    >
                      {image ? (
                        <img src={image} alt={`${label} preview`} className="max-h-32 max-w-full rounded object-contain" />
                      ) : (
                        <>
                          <FileCheck2 className="h-5 w-5 text-[#7510a8]" />
                          <span className="text-sm font-semibold text-slate-700">{label}</span>
                          <span className="text-xs text-slate-400">Choose image</span>
                        </>
                      )}
                      {image && <span className="text-xs font-semibold text-[#7510a8]">Replace {label}</span>}
                      <input
                        className="sr-only"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={submitting}
                        onChange={(event) => void handleImageUpload(event, setImage)}
                      />
                    </label>
                  ))}
                </div>
              </div>
              {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
              <div className="mt-5 rounded-lg bg-slate-50 p-3.5 text-[11px] leading-5 text-slate-500">
                By selecting &quot;Sign and submit&quot;, you agree that your electronic signature is legally binding and represents your agreement to this contract.
              </div>
              <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                <a href="/" className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"><ArrowLeft className="h-3.5 w-3.5" /> Back to document</a>
                <Button className="w-full sm:w-auto" onClick={() => void handleSubmit()} disabled={(!hasSignature && !signatureUpload) || !cnicFrontUpload || !cnicBackUpload || submitting}>
                  {submitting ? <Skeleton className="h-4 w-4 rounded-full" /> : <FileCheck2 className="h-4 w-4" />}
                  {submitting ? 'Submitting...' : 'Sign and submit'}
                </Button>
              </div>
            </Card>
            <p className="mt-5 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Your signature is securely stored and this link can only be used once.
            </p>
          </>
        ) : null}
      </main>
    </div>
  );
}
