import '@/components/geo/geo-landing.css';
import '@/components/geo/geo-lead-dialog.css';
import '@/components/dayclear/dayclear.css';
import type { Metadata } from 'next';
import { GeoFonts } from '@/components/geo/GeoFonts';

const url = 'https://www.kolesnikovdesign.pro/dayclear';
const title = 'Dayclear: автоматизация отчетности по клиентам';
const description = 'Настройка отчетности для маркетологов и агентств. Показатели за нужный период, ваши пояснения и ответы клиента в одном выпуске. Внедрение от 29 000 ₽.';
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: url },
  openGraph: { type: 'website', url, siteName: 'Kolesnikov Design', title, description, locale: 'ru_RU' },
  twitter: { card: 'summary', title, description },
};
export default function DayclearLayout({ children }: { children: React.ReactNode }) {
  return <div className="geo-fonts font-sans" style={{ '--font-anton': 'var(--font-oswald)', '--font-space-mono': 'var(--font-plex-mono)', '--font-inter': 'var(--font-inter-cyr)' } as React.CSSProperties}>
    <GeoFonts />
    {children}
  </div>;
}
