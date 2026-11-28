import { ICONS, type IconName } from '../icons/icons.generated';

export type { IconName };

/** One icon family for the whole interface (Tabler Icons plus a few original glyphs). */
export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  const filled = name.startsWith('filled:');
  return (
    <svg
      className={className ? `ic ${className}` : 'ic'}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      // Markup is generated at build time from the bundled icon set.
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
