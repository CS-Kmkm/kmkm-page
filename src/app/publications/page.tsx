import PageLayout from '@/components/layout/PageLayout';
import PageContainer from '@/components/layout/PageContainer';
import PageHeading from '@/components/layout/PageHeading';
import PublicationList from '@/components/ui/PublicationList';
import StructuredData, { buildPublicationsSchema } from '@/components/common/StructuredData';
import { getPublications } from '@/data';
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

export default function PublicationsPage() {
  const publications = getPublications();

  return (
    <PageLayout title="論文">
      {/* schema.org records for exactly the papers this page lists */}
      <StructuredData data={buildPublicationsSchema(publications)} />
      <PageContainer>
        {/* Publications List */}
        <div className="bg-white dark:bg-gray-900 transition-colors duration-200">
          {publications.length > 0 ? (
            <PublicationList publications={publications} />
          ) : (
            <>
              <PageHeading className="mb-4 sm:mb-6 md:mb-8">論文</PageHeading>
              <div className="text-center py-12">
                <div className="text-gray-400 dark:text-gray-500 mb-4">
                  <svg
                    className="mx-auto h-12 w-12"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  公開中の論文はありません
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  追加した論文はここに表示されます。
                </p>
              </div>
            </>
          )}
        </div>
      </PageContainer>
    </PageLayout>
  );
}
