import { usePreferences } from '../../context/Preferences';
import { useEffect, useState } from 'react';
import { Code2, ExternalLink, Eye, Globe, X } from 'lucide-react';
import type { WebsiteProject } from '../../types/portfolio';
import { resolveAssetUrl } from '../../utils/assetUrl';

interface WebsitePreviewModalProps {
  project: WebsiteProject | null;
  onClose: () => void;
}

export function WebsitePreviewModal({
  project,
  onClose,
}: WebsitePreviewModalProps) {
  const { t } = usePreferences();
  const [showLiveIframe, setShowLiveIframe] = useState(false);

  useEffect(() => {
    setShowLiveIframe(false);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Website ${project.name}`}
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-inset shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {project.name}
              </h3>
              <p className="text-xs text-slate-400">{t('Tahun', 'Year')} {project.year}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('Tutup modal', 'Close dialog')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-inset">
            {showLiveIframe && project.allowIframePreview ? (
              <iframe
                src={project.liveUrl}
                title={`Pratinjau ${project.name}`}
                className="h-full w-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              />
            ) : (
              <img
                src={resolveAssetUrl(project.thumbnail)}
                alt={project.name}
                className="h-full w-full object-cover"
              />
            )}

            {project.allowIframePreview && (
              <button
                type="button"
                onClick={() => setShowLiveIframe((v) => !v)}
                className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-inset/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-amber-400 hover:text-slate-950 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                {showLiveIframe ? t('Tampilkan Thumbnail','Show thumbnail') : t('Pratinjau Live','Live preview')}
              </button>
            )}
          </div>

          <div className="mt-6 space-y-4">
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              {project.description}
            </p>

            {project.achievement && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-200">
                {t('Pencapaian terkait:', 'Related achievement:')} {project.achievement}
              </div>
            )}

            <div>
              <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                {t('Teknologi yang Digunakan', 'Technology stack')}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-white/10 bg-inset px-3 py-1 text-xs font-medium text-sky-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 bg-inset px-6 py-4">
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200"
          >
            {t('Kunjungi Website', 'Visit website')}
            <ExternalLink className="h-4 w-4" />
          </a>
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              <Code2 className="h-4 w-4" />
              Source Code
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
