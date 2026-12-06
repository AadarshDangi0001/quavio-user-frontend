import { Gift, Repeat, Sparkles, Star, Users, Zap } from 'lucide-react';

/** Colour + icon per card type (Spark orange, Treat gold, Gather blue, Encore purple…). */
export const CARD_THEME = {
  'first-visit': {
    grad: 'from-[#0b5d50] to-[#14876f]',
    ink: 'text-brand',
    solid: '#0b5d50',
    icon: Star,
    dot: 'bg-brand',
  },
  spark: {
    grad: 'from-[#f97316] to-[#dc4a0c]',
    ink: 'text-[#c2410c]',
    solid: '#ea580c',
    icon: Zap,
    dot: 'bg-[#f97316]',
  },
  treat: {
    grad: 'from-[#c9973f] to-[#7a4f12]',
    ink: 'text-cream-ink',
    solid: '#a16207',
    icon: Gift,
    dot: 'bg-gold',
  },
  duet: {
    grad: 'from-[#ec4899] to-[#9d174d]',
    ink: 'text-pink-ink',
    solid: '#db2777',
    icon: Sparkles,
    dot: 'bg-[#ec4899]',
  },
  gather: {
    grad: 'from-[#3b76f6] to-[#1e3a8a]',
    ink: 'text-blue-ink',
    solid: '#3b76f6',
    icon: Users,
    dot: 'bg-blue',
  },
  encore: {
    grad: 'from-[#8b5cf6] to-[#5b21b6]',
    ink: 'text-indigo-ink',
    solid: '#7c3aed',
    icon: Repeat,
    dot: 'bg-[#8b5cf6]',
  },
};
