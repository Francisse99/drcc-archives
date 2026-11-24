import { Image, Video, Music, FileText, Package } from 'lucide-react';

const TYPE_CONFIG = {
  photo: {
    label: 'Photo',
    icon: Image,
    className:
      'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border-blue-200 dark:border-blue-800/60',
  },
  vidéo: {
    label: 'Vidéo',
    icon: Video,
    className:
      'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800/60',
  },
  audio: {
    label: 'Audio',
    icon: Music,
    className:
      'bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300 border-orange-200 dark:border-orange-800/60',
  },
  document: {
    label: 'Document',
    icon: FileText,
    className:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
  },
  autre: {
    label: 'Autre',
    icon: Package,
    className:
      'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
};

export const Badge = ({ type, showIcon = true, size = 'md' }) => {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.autre;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border shadow-2xs ${
        sizeClasses[size] || sizeClasses.md
      } ${config.className}`}
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
};

export default Badge;
