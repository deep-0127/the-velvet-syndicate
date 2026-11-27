'use client';

import type { EmblemId, Faction } from '@velvet/engine';

interface RoleEmblemProps {
  emblem: EmblemId;
  faction?: Faction;
  size?: number;
  className?: string;
}

const FACTION_STROKE: Record<Faction, string> = {
  town: '#E0C097',
  syndicate: '#D96B6D',
  neutral: '#C8A879',
};

/**
 * Custom minimalist gold-line Tarot / speakeasy SVG emblems for every role.
 */
export function RoleEmblem({
  emblem,
  faction = 'town',
  size = 24,
  className = '',
}: RoleEmblemProps) {
  const stroke = FACTION_STROKE[faction];

  const renderGlyph = () => {
    switch (emblem) {
      case 'scales':
        return (
          <>
            <path d="M12 3v18M7 21h10M5 7h14" />
            <path d="M5 7l-2.5 5.5a3 3 0 0 0 5 0L5 7Zm14 0l-2.5 5.5a3 3 0 0 0 5 0L19 7Z" />
          </>
        );
      case 'eye':
        return (
          <>
            <path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z" />
            <circle cx="12" cy="12" r="2.75" />
            <path d="M12 3v2M12 19v2" />
          </>
        );
      case 'caduceus':
        return (
          <>
            <path d="M12 3v18M8 6h8M9 18h6" />
            <path d="M7 9c2.5-1.5 7.5-1.5 10 0M8 13.5c2 1.5 6 1.5 8 0" />
          </>
        );
      case 'shield':
        return (
          <>
            <path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6l7-3Z" />
            <path d="M12 7v9M9 11h6" />
          </>
        );
      case 'revolver':
        return (
          <>
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </>
        );
      case 'gavel':
        return (
          <>
            <path d="M14 4l6 6-2.5 2.5-6-6L14 4Z" />
            <path d="M11.5 9.5L4 17l3 3 7.5-7.5M3 21h10" />
          </>
        );
      case 'rose':
        return (
          <>
            <path d="M12 21v-7M12 14c-3.5 0-6-2.5-6-6 0-2 1.5-4 6-5 4.5 1 6 3 6 5 0 3.5-2.5 6-6 6Z" />
            <path d="M9.5 8.5c1-1.5 4-1.5 5 0M9 17.5l3-1.5 3 1.5" />
          </>
        );
      case 'signet':
        return (
          <>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 6l4.5 6-4.5 6-4.5-6L12 6Z" />
            <circle cx="12" cy="12" r="1.4" />
          </>
        );
      case 'dagger':
        return (
          <>
            <path d="M12 2l2.5 9.5-2.5 2.5-2.5-2.5L12 2Z" />
            <path d="M7 14h10M12 14v7M10 21h4" />
          </>
        );
      case 'mask':
        return (
          <>
            <path d="M3 9c3-2 15-2 18 0-1 6-4.5 8-9 8s-8-2-9-8Z" />
            <path d="M7.5 11.5h2.5M14 11.5h2.5" />
          </>
        );
      case 'frame':
        return (
          <>
            <rect x="4" y="4" width="16" height="16" rx="1" />
            <rect x="7.5" y="7.5" width="9" height="9" />
            <path d="M4 4l3.5 3.5M20 4l-3.5 3.5M4 20l3.5-3.5M20 20l-3.5-3.5" />
          </>
        );
      case 'jester_cap':
        return (
          <>
            <path d="M4 17c2-6 5-9 8-12 3 3 6 6 8 12H4Z" />
            <circle cx="4" cy="17" r="1.5" />
            <circle cx="12" cy="5" r="1.5" />
            <circle cx="20" cy="17" r="1.5" />
            <path d="M7 17v2h10v-2" />
          </>
        );
      case 'lantern':
        return (
          <>
            <path d="M9 4h6M8 7h8l1 10H7L8 7ZM7 20h10" />
            <path d="M12 10v4" />
          </>
        );
      case 'star':
        return (
          <path d="M12 3l2.6 5.6L21 9.5l-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.4-.9L12 3Z" />
        );
      case 'keys':
        return (
          <>
            <circle cx="8" cy="9" r="4" />
            <path d="M11.5 11.5L20 20M16 16l2.5-2.5M18 18l2-2" />
          </>
        );
      case 'owl':
        return (
          <>
            <path d="M6 5l3 3h6l3-3v8a6 6 0 0 1-12 0V5Z" />
            <circle cx="9.5" cy="11.5" r="1.3" />
            <circle cx="14.5" cy="11.5" r="1.3" />
            <path d="M12 13.5l-1 1.5h2l-1-1.5Z" />
          </>
        );
      case 'compass':
        return (
          <>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M15.5 8.5l-2 5-5 2 2-5 5-2Z" />
          </>
        );
      case 'cracked_goblet':
        return (
          <>
            <path d="M6 4h12l-1.5 7a4.5 4.5 0 0 1-9 0L6 4Z" />
            <path d="M12 15v5M8.5 20h7M12 4l-1.5 3.5 2 2L11 12" />
          </>
        );
      case 'vial':
        return (
          <>
            <path d="M9 3h6M10 3v5l-4.5 8.5A2.5 2.5 0 0 0 7.7 20h8.6a2.5 2.5 0 0 0 2.2-3.5L14 8V3" />
            <path d="M7.5 15h9" />
          </>
        );
      case 'flame':
        return (
          <path d="M12 2.5c2.5 3.5 6 6.2 6 11a6 6 0 1 1-12 0c0-3 1.8-5.5 3.5-7.5 0 2 1 3 2.5 3-1-2.5-.5-4.5 0-6.5Z" />
        );
      case 'arrows':
        return (
          <>
            <path d="M4 8h16M16 4l4 4-4 4" />
            <path d="M20 16H4M8 12l-4 4 4 4" />
          </>
        );
      case 'quill':
        return (
          <>
            <path d="M20 4c-6 1-11 6-13 13l-3 3 3-1c7-2 12-7 13-15Z" />
            <path d="M7 17l7-7" />
          </>
        );
      case 'halo':
        return (
          <>
            <ellipse cx="12" cy="7" rx="7" ry="2.5" />
            <path d="M12 12v8M8.5 16h7" />
          </>
        );
      case 'dossier':
        return (
          <>
            <path d="M6 3h9l4 4v14H6V3Z" />
            <path d="M9 11h7M9 15h5" />
          </>
        );
      case 'broom':
        return (
          <>
            <path d="M19 4L9 14M6 12l6 6-4.5 2.5L4 17l2-5Z" />
          </>
        );
      case 'envelope':
        return (
          <>
            <rect x="3" y="6" width="18" height="12" rx="1" />
            <path d="M3 7l9 6 9-6" />
          </>
        );
      case 'razor':
        return (
          <>
            <path d="M4 18L17 5l3 3-9 9H4v1Z" />
            <path d="M14 8l3 3" />
          </>
        );
      case 'noose':
        return (
          <>
            <path d="M12 3v7M9 7h6" />
            <ellipse cx="12" cy="15.5" rx="4.5" ry="5" />
          </>
        );
      case 'hourglass':
        return (
          <>
            <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" />
          </>
        );
      case 'ear':
        return (
          <>
            <path d="M7 10a5 5 0 1 1 9.5 2.2c-.8 1.6-2 2.2-2.5 3.8-.4 1.3-1.4 2.5-3 2.5a2.5 2.5 0 0 1-2.5-2.5" />
            <path d="M10.5 10a2 2 0 1 1 3 1.7" />
          </>
        );
      case 'scalpel':
        return (
          <>
            <path d="M19 4l-9 9-6 7 7-3 9-9-1-4Z" />
          </>
        );
      case 'fingerprint':
        return (
          <>
            <path d="M7 11a5 5 0 0 1 10 0v3a5 5 0 0 1-3 4.6M10 11a2 2 0 0 1 4 0v4a3 3 0 0 1-2 2.8M12 11v4" />
          </>
        );
      case 'whisper_card':
        return (
          <>
            <rect x="4" y="5" width="16" height="14" rx="1.5" />
            <path d="M8 10h8M8 14h5" />
          </>
        );
      case 'strings':
        return (
          <>
            <path d="M5 4h14M8 4v14M12 4v10M16 4v14" />
            <circle cx="8" cy="19" r="1.5" />
            <circle cx="16" cy="19" r="1.5" />
          </>
        );
      default:
        return (
          <>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 7v10M7 12h10" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {renderGlyph()}
    </svg>
  );
}
