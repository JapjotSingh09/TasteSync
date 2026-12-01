import type { DecisionCategoryId } from '../types';

export type ArtworkKind =
  | 'pizza'
  | 'burger'
  | 'pasta'
  | 'noodles'
  | 'sandwich'
  | 'indian'
  | 'sushi'
  | 'ice-cream'
  | 'coffee'
  | 'action'
  | 'comedy'
  | 'horror'
  | 'romance'
  | 'thriller'
  | 'scifi'
  | 'animated'
  | 'mountains'
  | 'beaches'
  | 'cities'
  | 'landmarks'
  | 'forests'
  | 'roadtrip'
  | 'indoor-games'
  | 'outdoor-games'
  | 'video-games'
  | 'party-games'
  | 'puzzle'
  | 'arcade'
  | 'clothes'
  | 'shoes'
  | 'accessories'
  | 'gadgets'
  | 'books'
  | 'home'
  | 'picnic'
  | 'bowling'
  | 'outing'
  | 'karaoke'
  | 'museum'
  | 'pop'
  | 'rock'
  | 'hiphop'
  | 'lofi'
  | 'indie'
  | 'electronic'
  | 'classical'
  | 'custom';

const PALETTES: Record<DecisionCategoryId, { from: string; to: string; glow: string }> = {
  food: { from: '#24B8FF', to: '#8155FF', glow: '#38E0A4' },
  movies: { from: '#F04486', to: '#8155FF', glow: '#24B8FF' },
  travel: { from: '#FF8547', to: '#F04486', glow: '#24B8FF' },
  games: { from: '#8155FF', to: '#24B8FF', glow: '#38E0A4' },
  shopping: { from: '#F04486', to: '#FF8547', glow: '#8155FF' },
  activities: { from: '#38E0A4', to: '#24B8FF', glow: '#8155FF' },
  music: { from: '#8155FF', to: '#F04486', glow: '#24B8FF' },
  custom: { from: '#24B8FF', to: '#38E0A4', glow: '#8155FF' },
};

function glyphSvg(kind: ArtworkKind, accent: string): string {
  switch (kind) {
    case 'pizza':
      return `<path d="M120 42 L176 154 C140 170 100 170 64 154 Z" fill="url(#g)" opacity=".92"/><path d="M64 154 C100 170 140 170 176 154" stroke="#FF8547" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="118" cy="100" r="9" fill="#FF8547"/><circle cx="102" cy="130" r="8" fill="#F04486"/><circle cx="138" cy="128" r="8" fill="#FF8547"/><circle cx="122" cy="74" r="6" fill="#fff" opacity=".8"/>`;
    case 'burger':
      return `<path d="M68 98 C68 68 172 68 172 98 Z" fill="url(#g)"/><rect x="64" y="104" width="112" height="12" rx="6" fill="#38E0A4"/><rect x="66" y="120" width="108" height="16" rx="7" fill="#FF8547"/><path d="M70 140 H170 C170 156 70 156 70 140 Z" fill="url(#g)" opacity=".88"/><circle cx="100" cy="83" r="3" fill="#fff"/><circle cx="122" cy="78" r="3" fill="#fff"/><circle cx="142" cy="84" r="3" fill="#fff"/>`;
    case 'pasta':
      return `<path d="M64 114 H176 C172 148 150 164 120 164 C90 164 68 148 64 114 Z" fill="url(#g)" opacity=".9"/><path d="M78 110 C84 90 104 88 112 104 C120 86 142 88 148 106 C154 94 166 98 164 110" stroke="#FF8547" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="120" cy="96" r="9" fill="#F04486"/><path d="M138 66 L168 88" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
    case 'noodles':
      return `<path d="M66 112 H174 C170 148 148 164 120 164 C92 164 70 148 66 112 Z" fill="url(#g)" opacity=".9"/><path d="M84 112 V72 M104 112 V66 M124 112 V68 M144 112 V74" stroke="#24B8FF" stroke-width="5" stroke-linecap="round"/><path d="M78 70 L172 52 M82 82 L176 68" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;
    case 'sandwich':
      return `<path d="M64 126 L120 68 L176 126 Z" fill="url(#g)" opacity=".92"/><path d="M68 134 H172" stroke="#38E0A4" stroke-width="8" stroke-linecap="round"/><path d="M68 146 H172" stroke="#FF8547" stroke-width="10" stroke-linecap="round"/><circle cx="116" cy="108" r="6" fill="#fff" opacity=".65"/>`;
    case 'indian':
      return `<path d="M66 110 H174 C170 148 148 164 120 164 C92 164 70 148 66 110 Z" fill="url(#g)" opacity=".92"/><ellipse cx="120" cy="106" rx="48" ry="12" fill="#FF8547"/><path d="M96 86 C94 74 104 72 102 60 M120 84 C118 72 128 70 126 58 M144 86 C142 74 152 72 150 60" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/><circle cx="110" cy="106" r="4" fill="#fff"/><circle cx="132" cy="104" r="4" fill="#38E0A4"/>`;
    case 'sushi':
      return `<rect x="68" y="84" width="104" height="58" rx="26" fill="#f5f6ff" opacity=".94"/><rect x="82" y="96" width="76" height="34" rx="17" fill="url(#g)"/><circle cx="120" cy="113" r="10" fill="#FF8547"/><path d="M62 154 H178" stroke="#24B8FF" stroke-width="4" stroke-linecap="round" opacity=".75"/>`;
    case 'ice-cream':
      return `<path d="M92 106 L120 168 L148 106 Z" fill="#FF8547" opacity=".92"/><circle cx="106" cy="92" r="20" fill="#F04486"/><circle cx="134" cy="92" r="20" fill="#24B8FF"/><circle cx="120" cy="74" r="21" fill="url(#g)"/><circle cx="120" cy="52" r="6" fill="#fff"/>`;
    case 'coffee':
      return `<path d="M78 90 H152 V132 C152 152 136 164 115 164 C94 164 78 152 78 132 Z" fill="url(#g)" opacity=".92"/><path d="M152 98 H164 C174 98 174 126 164 126 H152" stroke="#24B8FF" stroke-width="7" fill="none"/><path d="M100 76 C96 64 106 60 104 50 M124 76 C120 64 130 60 128 50" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/>`;
    case 'action':
      return `<polygon points="128,50 84,116 118,116 106,168 158,100 122,100" fill="url(#g)"/><circle cx="120" cy="110" r="54" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none"/>`;
    case 'comedy':
      return `<circle cx="120" cy="110" r="50" fill="url(#g)" opacity=".9"/><circle cx="102" cy="96" r="6" fill="#090b1a"/><circle cx="138" cy="96" r="6" fill="#090b1a"/><path d="M94 118 C104 140 136 140 146 118 Z" fill="#090b1a"/>`;
    case 'horror':
      return `<path d="M84 156 V104 C84 74 156 74 156 104 V156 L140 142 L120 156 L100 142 Z" fill="url(#g)" opacity=".92"/><circle cx="106" cy="106" r="7" fill="#090b1a"/><circle cx="134" cy="106" r="7" fill="#090b1a"/><ellipse cx="120" cy="126" rx="7" ry="10" fill="#090b1a"/>`;
    case 'romance':
      return `<path d="M120 158 C80 130 66 104 66 86 C66 68 82 56 98 56 C109 56 116 62 120 70 C124 62 131 56 142 56 C158 56 174 68 174 86 C174 104 160 130 120 158 Z" fill="url(#g)"/><circle cx="96" cy="82" r="6" fill="#fff" opacity=".45"/>`;
    case 'thriller':
      return `<rect x="68" y="70" width="104" height="80" rx="14" fill="url(#g)" opacity=".26" stroke="url(#g)" stroke-width="5"/><circle cx="120" cy="110" r="24" stroke="#fff" stroke-width="5" fill="none"/><circle cx="120" cy="110" r="8" fill="#F04486"/><path d="M138 128 L162 152" stroke="#24B8FF" stroke-width="7" stroke-linecap="round"/>`;
    case 'scifi':
      return `<path d="M120 48 C144 74 148 112 134 142 H106 C92 112 96 74 120 48 Z" fill="url(#g)"/><circle cx="120" cy="96" r="10" fill="#090b1a" stroke="#24B8FF" stroke-width="4"/><path d="M96 124 L76 146 L104 142 M144 124 L164 146 L136 142" fill="#F04486"/>`;
    case 'animated':
      return `<polygon points="120,52 135,92 178,94 144,120 156,162 120,138 84,162 96,120 62,94 105,92" fill="url(#g)"/><circle cx="120" cy="110" r="14" fill="#fff" opacity=".85"/>`;
    case 'mountains':
      return `<polygon points="56,154 106,72 154,154" fill="url(#g)" opacity=".92"/><polygon points="112,154 148,92 186,154" fill="#24B8FF" opacity=".75"/><polygon points="94,92 106,72 118,92 108,88" fill="#fff" opacity=".9"/>`;
    case 'beaches':
      return `<circle cx="146" cy="78" r="20" fill="#FF8547"/><path d="M56 128 Q88 110 120 128 T184 128" stroke="#24B8FF" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M56 148 Q88 130 120 148 T184 148" stroke="url(#g)" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    case 'cities':
      return `<rect x="64" y="96" width="30" height="64" rx="4" fill="#24B8FF" opacity=".75"/><rect x="100" y="64" width="38" height="96" rx="5" fill="url(#g)"/><rect x="144" y="84" width="32" height="76" rx="4" fill="#F04486" opacity=".8"/><rect x="110" y="78" width="7" height="10" fill="#fff"/><rect x="123" y="78" width="7" height="10" fill="#fff"/><rect x="110" y="98" width="7" height="10" fill="#fff"/><rect x="123" y="98" width="7" height="10" fill="#fff"/>`;
    case 'landmarks':
      return `<path d="M68 154 H172 M80 154 V96 M106 154 V96 M134 154 V96 M160 154 V96" stroke="url(#g)" stroke-width="8" stroke-linecap="round"/><polygon points="64,96 120,56 176,96" fill="url(#g)"/>`;
    case 'forests':
      return `<polygon points="92,138 120,64 148,138" fill="#38E0A4" opacity=".9"/><polygon points="68,148 94,88 120,148" fill="url(#g)" opacity=".8"/><polygon points="120,148 146,88 172,148" fill="#24B8FF" opacity=".8"/><rect x="115" y="138" width="10" height="22" rx="3" fill="#FF8547"/>`;
    case 'roadtrip':
      return `<path d="M96 162 L114 64 H126 L144 162 Z" fill="url(#g)" opacity=".88"/><path d="M120 74 V92 M120 106 V126 M120 140 V156" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="164" cy="76" r="14" fill="#FF8547"/>`;
    case 'indoor-games':
      return `<rect x="72" y="68" width="96" height="96" rx="18" fill="url(#g)" opacity=".9"/><circle cx="98" cy="94" r="8" fill="#fff"/><circle cx="142" cy="94" r="8" fill="#fff"/><circle cx="120" cy="116" r="8" fill="#fff"/><circle cx="98" cy="138" r="8" fill="#fff"/><circle cx="142" cy="138" r="8" fill="#fff"/>`;
    case 'outdoor-games':
      return `<circle cx="120" cy="110" r="46" fill="url(#g)" opacity=".92"/><path d="M74 110 H166 M120 64 V156 M86 78 C108 100 108 120 86 142 M154 78 C132 100 132 120 154 142" stroke="#090b1a" stroke-width="4" fill="none"/>`;
    case 'video-games':
      return `<rect x="64" y="84" width="112" height="58" rx="28" fill="url(#g)" opacity=".94"/><path d="M88 113 H108 M98 103 V123" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="140" cy="105" r="6" fill="#38E0A4"/><circle cx="154" cy="119" r="6" fill="#F04486"/>`;
    case 'party-games':
      return `<polygon points="84,158 104,78 158,132" fill="url(#g)"/><circle cx="150" cy="70" r="7" fill="#24B8FF"/><circle cx="168" cy="94" r="6" fill="#38E0A4"/><circle cx="132" cy="56" r="5" fill="#FF8547"/>`;
    case 'puzzle':
      return `<path d="M80 76 H112 C112 64 128 64 128 76 H160 V108 C172 108 172 124 160 124 V156 H80 V124 C92 124 92 108 80 108 Z" fill="url(#g)" opacity=".92"/>`;
    case 'arcade':
      return `<rect x="80" y="56" width="80" height="108" rx="14" fill="url(#g)" opacity=".88"/><rect x="92" y="70" width="56" height="42" rx="6" fill="#090b1a"/><circle cx="106" cy="134" r="7" fill="#38E0A4"/><circle cx="134" cy="134" r="7" fill="#F04486"/>`;
    case 'clothes':
      return `<path d="M86 68 L62 88 L78 108 L90 98 V158 H150 V98 L162 108 L178 88 L154 68 C142 80 98 80 86 68 Z" fill="url(#g)" opacity=".94"/>`;
    case 'shoes':
      return `<path d="M64 134 C68 102 90 92 108 78 L128 102 C148 106 174 114 176 138 H64 Z" fill="url(#g)"/><rect x="64" y="138" width="112" height="12" rx="6" fill="#fff" opacity=".9"/>`;
    case 'accessories':
      return `<rect x="74" y="88" width="92" height="68" rx="14" fill="url(#g)" opacity=".92"/><path d="M98 88 V76 C98 62 142 62 142 76 V88" stroke="#fff" stroke-width="6" fill="none"/><circle cx="120" cy="122" r="10" fill="#090b1a"/>`;
    case 'gadgets':
      return `<rect x="78" y="64" width="84" height="100" rx="18" fill="url(#g)" opacity=".9"/><rect x="90" y="78" width="60" height="62" rx="8" fill="#090b1a"/><circle cx="120" cy="152" r="6" fill="#fff"/>`;
    case 'books':
      return `<rect x="74" y="64" width="44" height="92" rx="6" fill="url(#g)"/><rect x="122" y="64" width="44" height="92" rx="6" fill="#24B8FF" opacity=".88"/><path d="M84 84 H108 M132 84 H156" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    case 'home':
      return `<polygon points="64,108 120,60 176,108" fill="url(#g)"/><rect x="80" y="108" width="80" height="52" rx="6" fill="url(#g)" opacity=".8"/><rect x="110" y="126" width="20" height="34" rx="4" fill="#090b1a"/>`;
    case 'picnic':
      return `<path d="M74 106 H166 L154 154 H86 Z" fill="url(#g)" opacity=".92"/><path d="M92 106 C92 74 148 74 148 106" stroke="#fff" stroke-width="6" fill="none"/><circle cx="120" cy="130" r="8" fill="#38E0A4"/>`;
    case 'bowling':
      return `<circle cx="112" cy="122" r="36" fill="url(#g)"/><circle cx="102" cy="110" r="5" fill="#090b1a"/><circle cx="118" cy="108" r="5" fill="#090b1a"/><circle cx="110" cy="124" r="5" fill="#090b1a"/><path d="M150 62 C156 62 158 76 154 88 L160 148 H140 L146 88 C142 76 144 62 150 62 Z" fill="#fff" opacity=".9"/>`;
    case 'outing':
      return `<circle cx="120" cy="106" r="34" fill="url(#g)" opacity=".92"/><path d="M120 62 V52 M120 160 V150 M76 106 H66 M174 106 H164 M89 75 L82 68 M158 144 L151 137 M151 75 L158 68 M82 144 L89 137" stroke="#24B8FF" stroke-width="5" stroke-linecap="round"/>`;
    case 'karaoke':
      return `<circle cx="120" cy="84" r="24" fill="url(#g)"/><rect x="112" y="106" width="16" height="48" rx="8" fill="#fff" opacity=".88"/><path d="M92 84 H148" stroke="#090b1a" stroke-width="4"/>`;
    case 'museum':
      return `<path d="M68 154 H172 M84 154 V98 M120 154 V98 M156 154 V98" stroke="url(#g)" stroke-width="10" stroke-linecap="round"/><polygon points="64,98 120,62 176,98" fill="#24B8FF"/>`;
    case 'pop':
    case 'rock':
    case 'hiphop':
    case 'lofi':
    case 'indie':
    case 'electronic':
    case 'classical':
      return `<circle cx="96" cy="140" r="18" fill="url(#g)"/><circle cx="146" cy="130" r="18" fill="#24B8FF"/><path d="M110 140 V74 L160 62 V130" stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="120" cy="110" r="54" stroke="${accent}" stroke-opacity=".18" stroke-width="3" fill="none"/>`;
    case 'custom':
    default:
      return `<polygon points="120,54 134,94 176,108 134,122 120,162 106,122 64,108 106,94" fill="url(#g)"/><circle cx="164" cy="68" r="8" fill="#38E0A4"/><circle cx="76" cy="148" r="7" fill="#F04486"/>`;
  }
}

export function buildOptionArtwork(category: DecisionCategoryId, kind: ArtworkKind): string {
  const palette = PALETTES[category];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 210" width="240" height="210">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#171D38"/>
        <stop offset="100%" stop-color="#090B1A"/>
      </linearGradient>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.from}"/>
        <stop offset="100%" stop-color="${palette.to}"/>
      </linearGradient>
      <radialGradient id="halo" cx="50%" cy="45%" r="52%">
        <stop offset="0%" stop-color="${palette.glow}" stop-opacity=".28"/>
        <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="240" height="210" rx="22" fill="url(#bg)"/>
    <circle cx="120" cy="105" r="86" fill="url(#halo)"/>
    <circle cx="120" cy="105" r="72" fill="none" stroke="#ffffff" stroke-opacity=".07" stroke-dasharray="6 6"/>
    ${glyphSvg(kind, palette.glow)}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
