import React from 'react';
import {
  AlertTriangle,
  Building2,
  Bus,
  Construction,
  Droplets,
  Footprints,
  HelpCircle,
  Lightbulb,
  Sparkles,
  TrafficCone,
  Trash2,
  Trees,
  Volume2,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  Construction,
  Droplets,
  Wind,
  Trash2,
  Building2,
  Lightbulb,
  Waves,
  Zap,
  TrafficCone,
  Footprints,
  Trees,
  Bus,
  AlertTriangle,
  Volume2,
  Sparkles,
  HelpCircle,
};

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-5 h-5',
}) => {
  const Icon = ICON_MAP[name] ?? HelpCircle;
  return <Icon className={className} aria-hidden={true} />;
};
