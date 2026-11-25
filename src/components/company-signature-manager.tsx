'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, LoaderCircle, Pencil, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  deleteCompanySignature,
  fetchCompanySignature,
  saveCompanySignature,
} from '@/lib/api';

export function CompanySignatureManager() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void fetchCompanySignature()
      .then(({ signatureDataUrl: savedSignature }) => {
        if (active) setSignatureDataUrl(savedSignature);
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Unable to load the company signature.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function clearCanvas() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
  }

  function startDrawing(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (saving) return;
    event.preventDefault();
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const context = canvas.getContext('2d');
    if (!context) return;
    const scaleX = canvas.width / bounds.width;
    const scaleY = canvas.height / bounds.height;
    canvas.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo((event.clientX - bounds.left) * scaleX, (event.clientY - bounds.top) * scaleY);
    drawingRef.current = true;
  }

  function draw(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    event.preventDefault();
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const context = canvas.getContext('2d');
    if (!context) return;
    const scaleX = canvas.width / bounds.width;
    const scaleY = canvas.height / bounds.height;
    context.lineTo((event.clientX - bounds.left) * scaleX, (event.clientY - bounds.top) * scaleY);
    context.strokeStyle = '#1e1b2e';
    context.lineWidth = Math.max(2, 3.5 * scaleX);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke();
    setHasDrawing(true);
  }

  function stopDrawing() {
    drawingRef.current = false;
  }

  function startEditing() {
    setError('');
    setNotice('');
    setConfirmDelete(false);
    setHasDrawing(false);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setHasDrawing(false);
    setError('');
  }

  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawing) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const newSignature = canvas.toDataURL('image/png');
      const result = await saveCompanySignature(newSignature);
      setSignatureDataUrl(newSignature);
      setEditing(false);
      setNotice(result.warning ?? 'Signature saved and will appear on new signed PDFs.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save the company signature.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      await deleteCompanySignature();
      setSignatureDataUrl(null);
      setConfirmDelete(false);
      setNotice('Company signature deleted.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete the company signature.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card id="settings" className="overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-5">
        <h2 className="text-[15px] font-bold text-slate-900">Nimra Naveed signature</h2>
        <p className="mt-1 text-xs text-slate-500">
          Manage the company signature shown beside the company contact on new PDFs.
        </p>
      </div>
      <div className="space-y-4 p-5">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500" role="status">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading signature...
          </div>
        ) : editing ? (
          <>
            <p className="text-xs text-slate-500">Draw your signature below with your mouse or touchscreen.</p>
            <div className="overflow-hidden rounded-lg border border-dashed border-slate-300 bg-white">
              <canvas
                ref={canvasRef}
                width={900}
                height={180}
                aria-label="Draw Nimra Naveed's signature"
                className="block h-auto w-full touch-none cursor-crosshair"
                onPointerDown={startDrawing}
                onPointerMove={draw}
                onPointerUp={stopDrawing}
                onPointerCancel={stopDrawing}
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={clearCanvas} disabled={!hasDrawing || saving}>
                <RotateCcw className="h-4 w-4" /> Clear
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={cancelEditing} disabled={saving}>
                <X className="h-4 w-4" /> Cancel
              </Button>
              <Button type="button" size="sm" onClick={() => void handleSave()} disabled={!hasDrawing || saving}>
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? 'Saving...' : 'Save signature'}
              </Button>
            </div>
          </>
        ) : signatureDataUrl ? (
          <>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <img src={signatureDataUrl} alt="Saved signature for Nimra Naveed" className="h-16 w-full object-contain" />
            </div>
            {confirmDelete ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2.5">
                <p className="text-xs text-red-700">Delete the saved company signature?</p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-red-600 hover:bg-red-700"
                    onClick={() => void handleDelete()}
                    disabled={deleting}
                  >
                    {deleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    {deleting ? 'Deleting...' : 'Delete'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
                <Button type="button" size="sm" onClick={startEditing}>
                  <Pencil className="h-4 w-4" /> Edit signature
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center">
            <p className="text-sm font-medium text-slate-700">No company signature saved</p>
            <Button type="button" size="sm" className="mt-3" onClick={startEditing}>
              <Pencil className="h-4 w-4" /> Add signature
            </Button>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {notice && (
          <p role="status" className="flex items-start gap-1.5 text-xs text-emerald-700">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {notice}
          </p>
        )}
      </div>
    </Card>
  );
}
