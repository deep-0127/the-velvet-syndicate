'use client';

import {
  Activity,
  Award,
  Binoculars,
  Compass,
  Crosshair,
  Crown,
  Ear,
  Eye,
  Feather,
  FileText,
  Fingerprint,
  Flame,
  FlaskConical,
  Flower2,
  Gavel,
  Ghost,
  HeartPulse,
  Hourglass,
  KeyRound,
  Lamp,
  Mail,
  MessageSquareDashed,
  Scale,
  Scissors,
  Shield,
  Shuffle,
  Skull,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Swords,
  Syringe,
  Theater,
  Trash2,
  UserX,
  Volume2,
  WineOff,
  Frame,
} from 'lucide-react';

interface RoleIconProps {
  emblem: string;
  className?: string;
}

/**
 * Distinct, domain-authentic icon mapping for every single role emblem in
 * @velvet/engine (39 unique emblems, plus clean fallback for future additions).
 */
export function RoleIcon({ emblem, className = 'w-4 h-4' }: RoleIconProps) {
  switch (emblem) {
    case 'scales':
      return <Scale className={className} aria-hidden="true" />;
    case 'eye':
      return <Eye className={className} aria-hidden="true" />;
    case 'caduceus':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'revolver':
      return <Crosshair className={className} aria-hidden="true" />;
    case 'gavel':
      return <Gavel className={className} aria-hidden="true" />;
    case 'rose':
      return <Flower2 className={className} aria-hidden="true" />;
    case 'signet':
      return <Crown className={className} aria-hidden="true" />;
    case 'dagger':
      return <Swords className={className} aria-hidden="true" />;
    case 'mask':
      return <Theater className={className} aria-hidden="true" />;
    case 'frame':
      return <Frame className={className} aria-hidden="true" />;
    case 'jester_cap':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'lantern':
      return <Lamp className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'keys':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'owl':
      return <Binoculars className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'medallion':
      return <Award className={className} aria-hidden="true" />;
    case 'crystal':
      return <Ghost className={className} aria-hidden="true" />;
    case 'whistle':
      return <Volume2 className={className} aria-hidden="true" />;
    case 'dossier':
      return <FileText className={className} aria-hidden="true" />;
    case 'broom':
      return <Trash2 className={className} aria-hidden="true" />;
    case 'envelope':
      return <Mail className={className} aria-hidden="true" />;
    case 'shadow':
      return <UserX className={className} aria-hidden="true" />;
    case 'syringe':
      return <Syringe className={className} aria-hidden="true" />;
    case 'noose':
      return <Skull className={className} aria-hidden="true" />;
    case 'razor':
      return <Scissors className={className} aria-hidden="true" />;
    case 'hourglass':
      return <Hourglass className={className} aria-hidden="true" />;
    case 'cracked_goblet':
      return <WineOff className={className} aria-hidden="true" />;
    case 'ear':
      return <Ear className={className} aria-hidden="true" />;
    case 'scalpel':
      return <Stethoscope className={className} aria-hidden="true" />;
    case 'fingerprint':
      return <Fingerprint className={className} aria-hidden="true" />;
    case 'whisper_card':
      return <MessageSquareDashed className={className} aria-hidden="true" />;
    case 'quill':
      return <Feather className={className} aria-hidden="true" />;
    case 'halo':
      return <Sun className={className} aria-hidden="true" />;
    case 'arrows':
      return <Shuffle className={className} aria-hidden="true" />;
    case 'vial':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'strings':
      return <Activity className={className} aria-hidden="true" />;
    default:
      return <Crown className={className} aria-hidden="true" />;
  }
}
