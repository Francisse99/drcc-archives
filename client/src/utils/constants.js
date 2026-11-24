/**
 * Constantes globales de l'application client DRCC
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:3000/api/v1';

export const ROLES = {
  ADMIN: 'ADMIN',
  AGENT: 'AGENT',
};

// ATTENTION : 'vidéo' avec accent est la valeur exacte requise par l'énumération backend
export const TYPE_CONTENU = [
  { value: 'photo', label: 'Photo', badgeClass: 'bg-blue-100 text-blue-800' },
  { value: 'vidéo', label: 'Vidéo', badgeClass: 'bg-purple-100 text-purple-800' },
  { value: 'audio', label: 'Audio', badgeClass: 'bg-orange-100 text-orange-800' },
  { value: 'document', label: 'Document', badgeClass: 'bg-emerald-100 text-emerald-800' },
  { value: 'autre', label: 'Autre', badgeClass: 'bg-slate-100 text-slate-800' },
];

export const FILE_UPLOAD_LIMITS = {
  maxCount: 10,
  maxSize: 100 * 1024 * 1024, // 100 Mo
  allowedExtensions: [
    '.jpg', '.jpeg', '.png', '.gif', '.webp', '.tiff', '.bmp',
    '.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv',
    '.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac',
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.odt', '.ods',
    '.zip', '.rar', '.7z', '.tar', '.gz'
  ],
};
