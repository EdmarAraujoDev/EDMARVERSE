import { motion } from 'framer-motion';
import {
  ExternalLink,
  FileText,
  Github,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Radio,
  X,
} from 'lucide-react';
import { profileData } from '../../data/profile';
import { uiStrings } from '../../data/i18n';
import type { Locale } from '../../types/portfolio';

interface ContactPanelProps {
  locale: Locale;
  onClose: () => void;
}

export function ContactPanel({ locale, onClose }: ContactPanelProps) {
  const strings = uiStrings[locale];

  return (
    <div
      data-ui="true"
      className="pointer-events-none fixed inset-x-3 top-20 bottom-4 sm:bottom-6 md:inset-x-6 z-40 flex items-center justify-center"
    >
      <motion.section
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        aria-label={strings.contactLabel}
        className="pointer-events-auto flex w-full max-w-[540px] max-h-full flex-col overflow-hidden rounded-3xl hud-glass"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
              <Radio className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
                {profileData.name}
              </div>
              <h2 className="font-display text-lg font-bold text-white">{strings.contactLabel}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label={strings.backToOverview}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs sm:text-sm text-emerald-100">
            {strings.openToWork}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <MapPin className="h-4 w-4 text-sky-400 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-300">
                  {strings.locationLabel}
                </div>
                <div className="text-sm font-medium text-white">{profileData.location}</div>
              </div>
            </div>

            <a
              href={profileData.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 hover:border-sky-400/50 hover:bg-sky-500/10 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Linkedin className="h-5 w-5 text-sky-400" />
                <div>
                  <div className="text-sm font-semibold text-white">LinkedIn</div>
                  <div className="text-xs text-slate-300">/in/edmarasajunior</div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </a>

            <a
              href={profileData.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 hover:border-purple-400/50 hover:bg-purple-500/10 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Github className="h-5 w-5 text-purple-300" />
                <div>
                  <div className="text-sm font-semibold text-white">GitHub</div>
                  <div className="text-xs text-slate-300">@EdmarAraujoDev</div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </a>

            {profileData.links.whatsapp && (
              <a
                href={profileData.links.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 hover:border-emerald-400/50 hover:bg-emerald-500/10 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-5 w-5 text-emerald-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">WhatsApp</div>
                    <div className="text-xs text-slate-300">(31) 99382-4991</div>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </a>
            )}

            {profileData.links.email && (
              <a
                href={`mailto:${profileData.links.email}`}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 hover:border-sky-400/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-amber-300" />
                  <div className="text-sm font-medium text-white">{profileData.links.email}</div>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-300" />
              </a>
            )}

            {profileData.links.resumeUrl && (
              <a
                href={profileData.links.resumeUrl}
                download="Curriculo-Edmar-Araujo.pdf"
                className="flex items-center justify-between rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-3 hover:bg-sky-500/25 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-sky-300" />
                  <div className="text-sm font-semibold text-white">{strings.downloadResume}</div>
                </div>
                <ExternalLink className="h-4 w-4 text-sky-200" />
              </a>
            )}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
