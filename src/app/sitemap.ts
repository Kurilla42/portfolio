import type { MetadataRoute } from 'next';

// Хост www: Vercel редиректит apex → www (307), sitemap должен отдавать конечные адреса,
// а не редиректящие.
const siteUrl = 'https://www.kolesnikovdesign.pro';

// Даты фиксированные, а не new Date(): иначе lastModified менялся бы на каждой сборке/запросе,
// поисковики перестают ему доверять и перестают использовать как сигнал для переобхода.
// Для / и /adw — дата последнего коммита, трогавшего src/app/page.tsx и src/app/adw
// (git log -1 --format=%cI). Для /geo (d24f014) и /dayclear (8f43c0e) —
// время успешного production-развёртывания Vercel – portfolio из статуса коммита GitHub.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: new Date('2026-06-08'),
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${siteUrl}/adw`,
      lastModified: new Date('2026-06-08'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/geo`,
      lastModified: new Date('2026-12-03T21:21:02Z'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/dayclear`,
      lastModified: new Date('2026-12-04T00:48:51Z'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    // /geo/agency в sitemap нет намеренно (правка владельца 24.09.2026): страница для агентств
    // живёт по прямой ссылке с noindex, прямой клиент не должен находить её через поиск.
  ];
}
