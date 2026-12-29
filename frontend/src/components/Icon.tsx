// Jeu d'icônes « trait » de la refonte (viewBox 24, trait 1.9, bouts arrondis).
const PATHS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  sparkles: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" />,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
  chevronRight: <path d="M9 6l6 6-6 6" />,
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  home: <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  tipi: <path d="M12 3L21 20H3z M12 11l4 9H8z" />,
  tribe: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 11a2.5 2.5 0 1 0 0-5M21 20c0-2.6-1.7-4.8-4-5.6" /></>,
  person: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /></>,
  personPlus: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M19 8v6M16 11h6" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  cart: <path d="M4 5h2l2 11h11l2-8H7M10 20a1 1 0 1 0 0-.1M17 20a1 1 0 1 0 0-.1" />,
  minus: <path d="M5 12h14" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  cutlery: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7h3" />,
  cloud: <path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4 4 0 0 1 0 9z" />,
  grip: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />,
  // Rayons des courses, mêmes tracés sur Android (ui/AisleIcons.kt). meat, milk,
  // bottle et babyBottle viennent de Hugeicons (MIT, voir THIRD_PARTY_NOTICES.md)
  leaf: <path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z M5 19l8-8" />,
  bread: <path d="M6 10a4 4 0 0 1 1-7h10a4 4 0 0 1 1 7v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z" />,
  meat: <path d="M17 16C19.76 16 22 13.76 22 11C22 9.87 21.62 8.83 21 7.99C18.87 5.17 16 4 12 4C8 4 2 6.86 2 10.5C2 11.88 3.11 13 4.5 13H8C9.32 12.96 12 13.5 14.23 15.16C15.02 15.69 15.97 16 17 16ZM2 10.5V11C2 13.82 2 15.24 2.87 16.12C3.75 17 5.17 17 8 17C9.32 16.96 12 17.5 14.23 19.16C15.02 19.69 15.97 20 17 20C19.76 20 22 17.76 22 15V11M18.5 11C18.5 11.82 17.82 12.5 17 12.5C16.17 12.5 15.5 11.82 15.5 11C15.5 10.17 16.17 9.5 17 9.5C17.82 9.5 18.5 10.17 18.5 11Z" />,
  milk: <path d="M14.72 5C15.63 5 16.36 4.32 16.36 3.5C16.36 2.67 15.63 2 14.72 2H9.27C8.36 2 7.63 2.67 7.63 3.5C7.63 4.32 8.36 5 9.27 5M15.24 4.92C16.86 7.89 18 10.37 18 13.77V18C18 21.30 17.24 22 13.63 22H10.36C6.75 22 6 21.30 6 18V13.77C6 10.37 7.10 7.88 8.72 4.91M6 12C6.57 12.5 8.09 12.47 8.98 12.27C9.60 12.14 10.27 12.30 10.69 12.76L11.52 13.66C11.99 14.18 12.71 14.43 13.42 14.31L14.46 14.14C15.04 14.05 15.61 14.29 16.00 14.70C17.22 16 18 16 18 16" />,
  jar: <path d="M7 4h10v3H7z M6 7h12v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z M9 13h6" />,
  snow: <path d="M12 3v18M4 7.5l16 9M4 16.5l16-9" />,
  bottle: <path d="M12 7V4.34C12 2.16 12.37 1.63 14.49 2.22L18 3.21M6 7L7.13 18.16C7.31 19.83 7.39 20.67 7.96 21.18C9.14 22.22 14.74 22.31 16.03 21.18C16.60 20.67 16.68 19.83 16.86 18.16L18 7M5 7H19M7 12H17M7 16H17" />,
  babyBottle: <path d="M17 10.49C17 10.49 18 12.99 18 16.24C18 17.42 17.87 18.49 17.70 19.38C17.49 20.51 17.39 21.07 16.83 21.53C16.27 21.99 15.61 21.99 14.29 21.99H9.70C8.38 21.99 7.72 21.99 7.16 21.53C6.60 21.07 6.50 20.51 6.29 19.38C6.12 18.49 6 17.42 6 16.24C6 12.99 7 10.49 7 10.49M7.00 10.51H17.00C17.14 9.69 16.92 8.12 14.96 7.49C14.49 7.35 13.95 7.07 13.70 6.61C13.48 6.20 13.38 5.64 13.71 5.02C14.31 3.88 13.73 2.48 12.48 2.08C12.32 2.03 12.16 2.00 12.00 2.00C11.82 1.99 11.65 2.03 11.48 2.08C10.23 2.48 9.65 3.88 10.25 5.02C10.58 5.64 10.47 6.20 10.26 6.61C10.02 7.06 9.50 7.46 9.02 7.61C7.67 8.04 6.73 9.06 7.00 10.51ZM15 13.99H17.5M15 17.99H17.5" />,
  share: <path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />,
  dots: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  euro: <path d="M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9" />,
  comment: <path d="M4 5h16v11H9l-5 4z" />,
  external: <path d="M7 17L17 7M9 7h8v8" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2" /></>,
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01" /></>,
  landscape: <><path d="M3 20l6-11 4 6 3-4 5 9z" /><circle cx="17" cy="6" r="2" /></>,
  // Catégories
  activite: <><circle cx="12" cy="12" r="9" /><path d="M12 7l4 3-1.5 4.5h-5L8 10z" /></>,
  cadeau: <><rect x="3" y="8" width="18" height="5" rx="1" /><path d="M5 13v8h14v-8M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z" /></>,
  recette: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7h3" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  livre: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7" />,
  deco: <><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" /><circle cx="7.5" cy="11" r="1" /><circle cx="11" cy="7.5" r="1" /><circle cx="16" cy="8.5" r="1" /></>,
  // Compléments dans le même style
  pencil: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  camera: <path d="M4 8h3l2-3h6l2 3h3v11H4z M12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z" />,
  clipboard: <path d="M9 4h6v3H9z M7 6H5v15h14V6h-2" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  refresh: <path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.6 4.5M20 20v-3.5h-3.5" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></>,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.7 3.2-6 6.5-6s5.9 2.3 6.5 6M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .9 3.2 2.9 3.5 5.5" /></>,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  block: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  logout: <path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9" />,
  crown: <path d="M4 18h16M5 15L3.5 7l5 3.5L12 5l3.5 5.5 5-3.5L19 15z" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z" />,
  tag: <><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" /><circle cx="8" cy="8" r="1.5" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  bookmark: <path d="M6 4h12v17l-6-4-6 4z" />,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  beach: <path d="M21 12a9 9 0 0 0-18 0zM12 12v7a2 2 0 0 0 4 0M12 3v0" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  send: <path d="M4 12l16-8-6 16-2.5-6.5z" />,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-2.6 3.3M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  baby: <><circle cx="12" cy="9" r="5" /><path d="M10 9h.01M14 9h.01M10.5 11.5c.9.7 2.1.7 3 0M7 20c.8-2.4 2.7-4 5-4s4.2 1.6 5 4" /></>,
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  filled?: boolean;
}

export default function Icon({ name, size = 20, className = "", strokeWidth, filled }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`icon shrink-0 ${className}`}
      style={{ ...(strokeWidth ? { strokeWidth } : {}), ...(filled ? { fill: "currentColor" } : {}) }}
    >
      {PATHS[name]}
    </svg>
  );
}
