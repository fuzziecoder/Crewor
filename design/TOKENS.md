# Crewor Design Tokens (Aurora Theme)

Source of truth: [`src/styles/theme.css`](../src/styles/theme.css)

## Uploaded References
- [`design/logo-aurora-reference.jpg`](./logo-aurora-reference.jpg) — Primary mark (4-circle geometric shape with negative-space 4-point star) and signature Aurora background palette.
- [`design/wordmark-reference.jpg`](./wordmark-reference.jpg) — Custom lowercase rounded geometric `crewor` wordmark inspiration (`miracle`-style) with twin 4-point sparkles.
- [`design/onboarding-dashboard.jpg`](./onboarding-dashboard.jpg) — Mobile-first onboarding, hero metric cards, dark sheet headers, and floating bottom pill navigation.
- [`design/map-discovery.jpg`](./map-discovery.jpg) — Floating pill search bar, map pins, horizontal category chips, and horizontal card carousels.

## Color Tokens
| Token | Value | Usage |
|---|---|---|
| `--surface-paper` | `#FFFFFF` | Primary cards and crisp light panels |
| `--surface-bone` | `#F8F6F8` | Subtle secondary backgrounds |
| `--surface-pearl` | `#FFF7FB` | Base canvas under Aurora gradients |
| `--surface-glass` | `rgba(255, 255, 255, 0.78)` | Frosted cards over Aurora |
| `--surface-obsidian` | `#0A0A0A` | Dark headers, high-contrast cards, primary CTA pills |
| `--aurora-pink` | `#FFBDF0` | Top-left Aurora glow |
| `--aurora-lime` | `#E7FF2E` | Bottom-left Aurora glow & highlight accents |
| `--aurora-mint` | `#3FE652` | Top-right Aurora glow & positive badges |
| `--text-ink` | `#0A0A0A` | Primary headings, data figures, logo mark |
| `--text-ash` | `#6B6B73` | Secondary labels, metadata, subtitles |
| `--border-hairline` | `#E7E5EA` | Subtle 1px dividers (flat, no heavy shadows) |

## Typography & Geometry
- **Display Font:** `Outfit` / `Plus Jakarta Sans` (regular/medium/semibold)
- **Body Font:** `Inter`
- **Spacing Grid:** Strict `4px` / `8px`
- **Radii:** `16px` cards, `24px` bottom sheets, `10px` inputs, `8px` standard buttons, `9999px` pill nav/filter chips/hero CTAs
- **Brand Assets:** All SVGs live in `public/brand/` (pure vector paths, zero external font dependency).
