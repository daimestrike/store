const PALETTES: Array<[string, string]> = [
  ["#e8f1ff", "#1f7ae0"],
  ["#fff3e0", "#f7941d"],
  ["#e9f7ef", "#1f9d55"],
  ["#f3eeff", "#7c5cd6"],
  ["#fdecef", "#d6455c"],
  ["#e7f6f8", "#0e8a9c"],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function Glyph({ icon, color }: { icon: string; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (icon) {
    case "bag":
      return (
        <g {...common}>
          <path d="M22 26h36l-4 30H26z" />
          <path d="M32 26v-6a8 8 0 0 1 16 0v6" />
        </g>
      );
    case "cup":
      return (
        <g {...common}>
          <path d="M24 24h32l-4 34H28z" />
          <path d="M27 36h26" />
        </g>
      );
    case "coffee":
      return (
        <g {...common}>
          <path d="M24 28h32l-4 30H28z" />
          <path d="M22 22h36" />
          <path d="M34 42h12" />
        </g>
      );
    case "box":
      return (
        <g {...common}>
          <path d="M20 30h40v28H20z" />
          <path d="M20 30l6-8h28l6 8" />
          <path d="M40 22v36" />
        </g>
      );
    case "carton":
      return (
        <g {...common}>
          <path d="M18 32l22-10 22 10-22 10z" />
          <path d="M18 32v20l22 10 22-10V32" />
          <path d="M40 42v20" />
        </g>
      );
    case "tape":
      return (
        <g {...common}>
          <circle cx="38" cy="38" r="16" />
          <circle cx="38" cy="38" r="6" />
          <path d="M54 38h10v14" />
        </g>
      );
    case "broom":
      return (
        <g {...common}>
          <path d="M48 18L30 40" />
          <path d="M24 44l10-10 12 12-10 10z" />
          <path d="M22 60l10-10" />
        </g>
      );
    case "ribbon":
      return (
        <g {...common}>
          <circle cx="40" cy="30" r="9" />
          <path d="M33 37l-7 21 14-8 14 8-7-21" />
        </g>
      );
    case "chem":
      return (
        <g {...common}>
          <path d="M34 20h12v10l8 14v14H26V44l8-14z" />
          <path d="M28 46h24" />
        </g>
      );
    case "napkin":
      return (
        <g {...common}>
          <path d="M22 24h36v36H22z" />
          <path d="M22 36h36M34 24v36" />
        </g>
      );
    case "gift":
      return (
        <g {...common}>
          <path d="M20 34h40v24H20z" />
          <path d="M20 34l4-8h32l4 8" />
          <path d="M40 26v32" />
        </g>
      );
    case "season":
      return (
        <g {...common}>
          <path d="M40 18v44M22 28l36 24M58 28L22 52" />
        </g>
      );
    case "pen":
      return (
        <g {...common}>
          <path d="M48 18l14 14-28 28-16 2 2-16z" />
          <path d="M44 22l14 14" />
        </g>
      );
    default:
      return (
        <g {...common}>
          <path d="M28 20h24v14H28z" />
          <path d="M34 34v24h12V34" />
          <path d="M26 58h28" />
        </g>
      );
  }
}

export function ProductThumb({
  seed,
  icon,
  src,
  alt = "",
  className = "w-full",
  ratio = "aspect-[4/3]",
}: {
  seed: string;
  icon: string;
  /** Фото товара из /public. Если не задано — рисуем пиктограмму категории. */
  src?: string;
  alt?: string;
  /** Размер задаётся здесь: по умолчанию на всю ширину контейнера. */
  className?: string;
  ratio?: string;
}) {
  const [bg, fg] = PALETTES[hash(seed) % PALETTES.length];

  if (src) {
    return (
      <div className={`${ratio} overflow-hidden rounded-lg bg-white ${className}`}>
        {/* Локальные файлы прайса: обычный img без оптимизации Next. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-contain" />
      </div>
    );
  }

  return (
    <div className={`${ratio} overflow-hidden rounded-lg ${className}`} style={{ background: bg }}>
      <svg viewBox="0 0 80 80" className="h-full w-full" role="img" aria-hidden="true">
        <Glyph icon={icon} color={fg} />
      </svg>
    </div>
  );
}
