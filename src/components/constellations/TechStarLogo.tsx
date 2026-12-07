import type { TechnologyNode } from '../../types/portfolio';

interface TechStarLogoProps {
  tech: TechnologyNode;
  size?: 'sm' | 'md';
}

export function TechStarLogo({ tech, size = 'sm' }: TechStarLogoProps) {
  const boxClass = size === 'sm' ? 'h-4 w-4' : 'h-6 w-6';
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  const renderSvg = () => {
    switch (tech.id) {
      case 'javascript':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <rect width="24" height="24" rx="4" fill="#f7df1e" />
            <path
              d="M7.5 16.8c.4.7.8 1.2 1.6 1.2.8 0 1.2-.3 1.2-1.5V10h2.1v6.6c0 2.3-1.3 3.4-3.3 3.4-1.7 0-2.7-.9-3.3-2l1.7-1.2zm6.4-.2c.5.8 1.2 1.4 2.3 1.4 1 0 1.6-.5 1.6-1.1 0-.8-.6-1.1-1.7-1.5l-.6-.2c-1.7-.7-2.8-1.6-2.8-3.4 0-1.7 1.3-3 3.3-3 1.4 0 2.5.5 3.2 1.8l-1.8 1.1c-.4-.7-.8-1-1.4-1-.7 0-1.1.4-1.1 1 0 .7.4 1 1.4 1.4l.6.2c2 .8 3.1 1.7 3.1 3.6 0 2-1.6 3.1-3.8 3.1-2.1 0-3.5-1-4.1-2.3l1.8-1.1z"
              fill="#111827"
            />
          </svg>
        );
      case 'typescript':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <rect width="24" height="24" rx="4" fill="#3178c6" />
            <path
              d="M13.5 12.2H11v7.3H9v-7.3H6.5v-1.7h7v1.7zm1.4 5.5c.5.3 1.3.6 2.1.6.9 0 1.4-.4 1.4-1 0-.6-.4-.9-1.4-1.3-1.4-.5-2.3-1.2-2.3-2.5 0-1.5 1.2-2.5 3.1-2.5.9 0 1.7.2 2.2.5l-.5 1.6c-.4-.2-1-.4-1.7-.4-.8 0-1.2.4-1.2.8 0 .6.5.8 1.5 1.2 1.5.5 2.2 1.3 2.2 2.5 0 1.5-1.1 2.6-3.3 2.6-1 0-2-.3-2.5-.6l.4-1.5z"
              fill="#ffffff"
            />
          </svg>
        );
      case 'python':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path
              d="M12 2c-3 0-4.8 1.3-4.8 3.5V8h4.9v1H5.5C3.5 9 2 10.4 2 13.2s1.3 4.3 3.4 4.3H7v-2.4c0-1.9 1.6-3.5 3.6-3.5h4.8c1.4 0 2.5-1.1 2.5-2.5V5.5C17.9 3.3 15.8 2 12 2zm-2.3 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"
              fill="#3b82f6"
            />
            <path
              d="M12 22c3 0 4.8-1.3 4.8-3.5V16H12v-1h6.5c2 0 3.5-1.4 3.5-4.2S20.7 6.5 18.6 6.5H17v2.4c0 1.9-1.6 3.5-3.6 3.5H8.6c-1.4 0-2.5 1.1-2.5 2.5v3.6C6.1 20.7 8.2 22 12 22zm2.3-2a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"
              fill="#facc15"
            />
          </svg>
        );
      case 'react':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="2.1" fill="#38bdf8" />
            <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#38bdf8" strokeWidth="1.4" />
            <ellipse
              cx="12"
              cy="12"
              rx="9.5"
              ry="3.8"
              transform="rotate(60 12 12)"
              stroke="#38bdf8"
              strokeWidth="1.4"
            />
            <ellipse
              cx="12"
              cy="12"
              rx="9.5"
              ry="3.8"
              transform="rotate(120 12 12)"
              stroke="#38bdf8"
              strokeWidth="1.4"
            />
          </svg>
        );
      case 'nodejs':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path
              d="M12 2L20.7 7v10L12 22l-8.7-5V7L12 2z"
              fill="#16a34a"
              fillOpacity="0.22"
              stroke="#4ade80"
              strokeWidth="1.6"
            />
            <text
              x="12"
              y="14.5"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#4ade80"
              fontFamily="monospace"
            >
              JS
            </text>
          </svg>
        );
      case 'docker':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path
              d="M4 13h15c1.3 0 2.3-.5 3-1.4-.6-.5-1.4-.6-2-.4.2-.8 0-1.6-.6-2.2-.7.6-1 1.4-.9 2.2H17V8h-3v3h-3V5H8v6H5v2H4zm-1 2c.4 3.5 3.3 5.5 7.4 5.5 4.8 0 8.8-2.3 10.6-6.5H3v1z"
              fill="#38bdf8"
            />
          </svg>
        );
      case 'github':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path
              fill="#f8fafc"
              d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.48 0-.24-.01-1.02-.01-1.86-2.78.62-3.37-1.21-3.37-1.21-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.05 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.72 0 0 .84-.27 2.75 1.05a9.35 9.35 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.75 0 3.92-2.34 4.78-4.57 5.04.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.48A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2z"
            />
          </svg>
        );
      case 'git':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
            <path d="M12 2l10 10-10 10L2 12 12 2z" fill="#f97316" />
            <circle cx="12" cy="9" r="1.6" fill="#fff" />
            <circle cx="12" cy="15.5" r="1.6" fill="#fff" />
            <circle cx="15.5" cy="12" r="1.6" fill="#fff" />
            <path d="M12 10.5v3.5M12 12h2" stroke="#fff" strokeWidth="1.4" />
          </svg>
        );
      case 'html5':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path d="M4 3l1.5 16.5L12 21.5l6.5-2L20 3H4z" fill="#ea580c" />
            <path
              d="M16.5 7.5H9.4l.3 2.8h6.5l-.6 6.1L12 17.6l-3.6-1.2-.2-2.4h2.1l.1 1.1 1.6.5 1.6-.5.2-2.5H7.8l-.6-7.2h9.5l-.2 2.1z"
              fill="#fff"
            />
          </svg>
        );
      case 'css3':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path d="M4 3l1.5 16.5L12 21.5l6.5-2L20 3H4z" fill="#2563eb" />
            <path
              d="M16.6 7.5H7.4l.2 2.1h6.8l-.2 2.2H8.8l.2 2h4.9l-.3 2.5-1.6.5-1.6-.5-.1-1.2H8.2l.2 2.6L12 18.8l3.6-1.1.8-8.2.2-2z"
              fill="#fff"
            />
          </svg>
        );
      case 'tailwind':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path
              d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.12 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.15 14.47 6 12 6zm-5 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.12 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.15 9.47 12 7 12z"
              fill="#22d3ee"
            />
          </svg>
        );
      case 'nextjs':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
            <path
              d="M8.5 16V8l7.5 10M15.5 8v4.5"
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        );
      case 'vite':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path d="M21 4L12.3 20.5 3.5 4l8.8 3.2L21 4z" fill="#a855f7" />
            <path d="M15.5 3.5L10.5 12h3.2L11 19l6.5-9h-3.3l1.3-6.5z" fill="#facc15" />
          </svg>
        );
      case 'postgresql':
      case 'mysql':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
            <ellipse cx="12" cy="6.5" rx="7" ry="2.8" stroke={tech.color} strokeWidth="1.7" />
            <path
              d="M5 6.5v11c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-11"
              stroke={tech.color}
              strokeWidth="1.7"
            />
            <path
              d="M5 12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8"
              stroke={tech.color}
              strokeWidth="1.4"
            />
          </svg>
        );
      case 'gemini':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
            <path
              d="M12 2c1.2 5.4 4.6 8.8 10 10-5.4 1.2-8.8 4.6-10 10-1.2-5.4-4.6-8.8-10-10 5.4-1.2 8.8-4.6 10-10z"
              fill="#60a5fa"
            />
          </svg>
        );
      case 'chatgpt':
        return (
          <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r="8.5"
              stroke="#34d399"
              strokeWidth="1.7"
              strokeDasharray="4 2"
            />
            <circle cx="12" cy="12" r="3.2" fill="#34d399" />
          </svg>
        );
      default:
        return (
          <span
            className="font-mono text-[8px] font-bold leading-none"
            style={{ color: tech.color }}
          >
            {tech.iconKey}
          </span>
        );
    }
  };

  return (
    <span
      className={`inline-flex ${boxClass} shrink-0 items-center justify-center rounded border border-white/15 bg-slate-950/85 shadow-sm`}
    >
      {renderSvg()}
    </span>
  );
}
