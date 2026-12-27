# Ghost Finance — Design tokens (Bloque 1)

Fuente de verdad para Olas 2–7. Tema **dark-first**; `:root` y `.dark` comparten el mismo set oscuro. Canales HSL en CSS (`hsl(var(--token))` vía Tailwind).

## Superficies

| Token | Hex | HSL |
| --- | --- | --- |
| `--background` | `#131313` | `0 0% 7.5%` |
| `--surface-shell` | `#171717` | `0 0% 9%` |
| `--card` / `--popover` | `#191919` | `0 0% 9.8%` |
| `--secondary` / `--muted` | `#242424` | `0 0% 14.1%` |

Fondo de app: `background-color` + textura `/noise.png` (blend overlay).

## Bordes y foco

| Token | Hex | HSL | Nota |
| --- | --- | --- | --- |
| `--border-subtle` | `#2d2a2e` | `285 4.5% 17.3%` | divisores suaves |
| `--border` | `#343034` | `300 4% 19.6%` | cards / modales |
| `--input` | `#766d7c` | `276 6.4% 45.7%` | controles ≥ 3:1 AA |
| `--ring` | `#c994ff` | `270 100% 79%` | `:focus-visible` |

## Texto (AA ≥ 4.5:1 sobre `#131313`)

| Token | Hex | HSL |
| --- | --- | --- |
| `--foreground` | `#f5f2f6` | `285 18.2% 95.7%` |
| `--muted-foreground` | `#b7b0bc` | `275 8.2% 71.4%` |
| `--nav-foreground` | `#c4bec8` | `276 8.3% 76.5%` |
| `--caption-foreground` | `#a9a4ae` | `270 5.8% 66.3%` |

## Acentos y semánticos

| Rol | Token | Hex |
| --- | --- | --- |
| CTA primario | `--primary` / `--primary-foreground` | `#dcac0a` / `#16120a` |
| Acento activo | `--accent` / `--accent-foreground` | `#2b2037` / `#d9b2ff` |
| Marca | `--brand` / `--brand-bright` | `#a855f7` / `#c994ff` |
| Ingreso / éxito | `--success` sobre `--success-foreground` | `#4ade80` / `#1d2821` |
| Gasto / error | `--destructive` sobre `--destructive-foreground` | `#f87171` / `#2b2021` |
| Alerta / interés | `--warning` sobre `--warning-foreground` | `#facc15` / `#352e19` |

## Radios

| Uso | Token / valor |
| --- | --- |
| Botones, inputs, pills, nav | `--radius: 0.5rem` (8px) → `rounded-md` |
| Contenedores internos | `--radius-container: 0.625rem` (10px) → `rounded-container` |
| Cards, modales, drawer | `--radius-card: 0.75rem` (12px) → `rounded-lg` / `rounded-[12px]` |

`DialogContent`: `bg-card`, `border-border`, `rounded-[12px]`, `max-w-[500px]`, `p-5`.

## Tipografía y CSP

- Familia: **Inter** (`400`, `500`, `600`, `700`) vía `next/font/google` en `src/app/layout.tsx`.
- Self-hosted → compatible con CSP `font-src 'self' data:` (sin `<link>` externos a Google Fonts).
- Favicon: `/mascot/cat-peek.svg`.

## Estados de marca

- Boot / entrada: fondo `#131313`, mascota `cat-peek.svg` 76×76, copy «Cargando tu panel…».
- `/forbbiden` y `not-found`: card `#191919`, borde `#343034`, radio 12px, CTA primario dorado.
