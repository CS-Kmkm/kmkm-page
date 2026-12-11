import { generatePageMetadata } from '@/lib/metadata';

export const metadata = generatePageMetadata({
  title: '論文',
  path: '/ja/publications',
  description: '投稿した論文一覧です。著者区分や査読の有無で絞り込みながら閲覧できます。',
  keywords: ['論文', '発表', '研究', '国外', 'ジャーナル'],
});

// Date-dependent content (upcoming/presented status, displayDate filtering) changes
// at most once a day, so regenerate daily instead of staying frozen at build time.
export const revalidate = 86400;

export { default } from '@/app/publications/page';
