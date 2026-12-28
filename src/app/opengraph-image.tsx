import { ImageResponse } from 'next/og'
import { SITE_NAME, SITE_TAGLINE } from '@/lib/seo'

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** OG image generated at build/request time — no external font fetches. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '72px 80px',
          backgroundColor: '#131313',
          backgroundImage:
            'radial-gradient(circle at 18% 20%, rgba(168,85,247,0.28) 0%, transparent 42%), radial-gradient(circle at 82% 78%, rgba(220,172,10,0.18) 0%, transparent 45%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              backgroundColor: '#2b2037',
              border: '1px solid #343034',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#c994ff',
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            GF
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: '#b7b0bc',
              letterSpacing: '0.04em',
            }}
          >
            ghostfinance
          </div>
        </div>

        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
            color: '#f5f2f6',
            marginBottom: 24,
          }}
        >
          {SITE_NAME}
        </div>

        <div
          style={{
            fontSize: 32,
            fontWeight: 500,
            lineHeight: 1.35,
            color: '#b7b0bc',
            maxWidth: 900,
          }}
        >
          {SITE_TAGLINE}
        </div>

        <div
          style={{
            marginTop: 48,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 22,
            color: '#a9a4ae',
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              backgroundColor: '#dcac0a',
            }}
          />
          Gastos · Ingresos · Deudas · Metas · Gmail
        </div>
      </div>
    ),
    { ...size },
  )
}
