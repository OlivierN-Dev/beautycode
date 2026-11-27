// Valeurs littérales autorisées hors tokens (porte G2)
export const LITERAL_WHITELIST = ['0', '1px', '100%', 'auto', 'none', 'inherit', 'currentColor', 'transparent'] as const;
export const WHITELISTED_UNITS = ['dvh', 'vh', 'vw', 'fr'] as const;
export const WHITELISTED_PROPERTIES = ['z-index', 'aspect-ratio'] as const;
