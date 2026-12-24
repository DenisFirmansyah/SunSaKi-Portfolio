import { usePreferences } from '../../context/Preferences';
import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Artwork2DItem } from '../../types/portfolio';
import { resolveAssetUrl } from '../../utils/assetUrl';

interface Artwork2DModalProps {
  artwork: Artwork2DItem | null;
  onClose: () => void;
}

export function Artwork2DModal({ artwork, onClose }: Artwork2DModalProps) {
  const { t } = usePreferences();
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [artwork]);

  useEffect(() => {
    if (!artwork) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [artwork, onClose]);

  if (!artwork) return null;

  const handleZoomIn = () => setZoom((z) => Math.min(4, +(z + 0.35).toFixed(2)));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, +(z - 0.35).toFixed(2));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Gambar 2D ${artwork.name}`}
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-inset shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/15 text-pink-300">
              <ImageIcon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-white sm:text-lg">
                {artwork.name}
              </h3>
              <p className="text-xs text-slate-400">
                {t('Penampil Karya 2D Penuh • Scroll / Tombol untuk Zoom', 'Artwork viewer • Scroll or use the buttons to zoom')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('Tutup modal gambar 2D', 'Close artwork')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12">
          {/* Full Image Viewer */}
          <div className="relative flex flex-col border-b border-white/10 bg-inset lg:col-span-8 lg:border-r lg:border-b-0">
            <div
              className={`relative flex h-[360px] w-full items-center justify-center overflow-hidden sm:h-[460px] lg:h-[540px] ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
              }`}
              onWheel={(e) => {
                e.preventDefault();
                if (e.deltaY < 0) handleZoomIn();
                else handleZoomOut();
              }}
              onPointerDown={(e) => {
                if (zoom <= 1) return;
                setDragging(true);
                dragStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  ox: offset.x,
                  oy: offset.y,
                };
              }}
              onPointerMove={(e) => {
                if (!dragging) return;
                setOffset({
                  x: dragStartRef.current.ox + (e.clientX - dragStartRef.current.x),
                  y: dragStartRef.current.oy + (e.clientY - dragStartRef.current.y),
                });
              }}
              onPointerUp={() => setDragging(false)}
              onPointerLeave={() => setDragging(false)}
              onDoubleClick={() => (zoom > 1 ? handleReset() : setZoom(2))}
            >
              <img
                src={resolveAssetUrl(artwork.fullImage)}
                alt={artwork.name}
                draggable={false}
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                }}
                className="max-h-full max-w-full select-none object-contain transition-transform duration-100"
              />
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-inset px-4 py-2.5">
              <span className="text-xs text-slate-400">
                Pembesaran: <strong className="text-white">{Math.round(zoom * 100)}%</strong>
                {zoom > 1 && ' • Seret gambar untuk menggeser'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                  {t('Perkecil', 'Zoom out')}
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= 4}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  {t('Perbesar', 'Zoom in')}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Detail Metadata Panel */}
          <aside className="flex flex-col p-6 lg:col-span-4">
            <div className="space-y-5">
              <div>
                <span className="text-[11px] font-bold tracking-widest text-pink-400 uppercase">
                  {t('Detail Gambar 2D', 'Artwork details')}
                </span>
                <h4 className="font-display mt-1 text-xl font-bold text-white">
                  {artwork.name}
                </h4>
              </div>

              <dl className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Tanggal Dibuat', 'Created')}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-white">
                      {artwork.createdAt}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Kontributor / Creator', 'Contributors')}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-white">
                      {artwork.creator}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Hak Kepemilikan', 'Ownership')}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-white">
                      {artwork.ownership}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Software yang Digunakan', 'Software')}
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {artwork.software.map((sw) => (
                        <span
                          key={sw}
                          className="rounded-lg border border-white/10 bg-inset px-2.5 py-1 text-xs font-medium text-slate-200"
                        >
                          {sw}
                        </span>
                      ))}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
