import React from 'react';
import logoFull from '../../assets/brand/testnexus-logo.png';

/**
 * TestNexus brand mark — a clean graduation-cap glyph rendered as SVG so it
 * stays crisp at small sizes (sidebar, auth, exam header). Pairs with the
 * full PNG logo used on the authentication screens.
 */
export function LogoMark({ size = 22, color = '#ffffff' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none"
      xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* mortarboard top */}
      <path d="M16 5 30 11 16 17 2 11 16 5Z" fill={color} />
      {/* cap base */}
      <path d="M8 14.2v5.1c0 2.2 3.6 4 8 4s8-1.8 8-4v-5.1L16 18 8 14.2Z"
        fill={color} opacity="0.78" />
      {/* tassel */}
      <path d="M27.5 11.6v5.4" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="27.5" cy="18.4" r="1.5" fill={color} />
    </svg>
  );
}

/**
 * Full lockup (mark + wordmark + tagline) from the brand PNG.
 * Used on login / register screens.
 */
export function LogoFull({ maxWidth = 230, className = '' }: { maxWidth?: number; className?: string }) {
  return <img src={logoFull} alt="TestNexus — Online Examination Platform" className={['block mx-auto mb-1.5 h-auto', className].join(' ')} style={{ maxWidth }} />;
}

export default LogoMark;
