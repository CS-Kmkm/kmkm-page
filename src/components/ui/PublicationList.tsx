'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import type { PublicationEntry, PublicationListProps } from '@/types';
import { useBooleanFilters } from '@/hooks/useBooleanFilters';
import { filterPublications } from '@/lib/publications/utils';
import PageHeading from '@/components/layout/PageHeading';
import PublicationEmptyState from './PublicationEmptyState';
import PublicationFilters, { PUBLICATION_FILTER_KEYS } from './PublicationFilters';
import PublicationItem from './PublicationItem';
import YearGroupedList from './YearGroupedList';
import { useI18n } from '@/lib/i18n';

const PublicationDetailModal = dynamic(() => import('./PublicationDetailModal'), { ssr: false });

// Warm the modal chunk on hover/focus so the first click opens it without a download wait.
const preloadPublicationDetailModal = () => { void import('./PublicationDetailModal'); };

const PublicationList = ({ publications }: PublicationListProps) => {
  const { messages } = useI18n();
  const {
    filters,
    toggleFilter,
    clearFilters
  } = useBooleanFilters(PUBLICATION_FILTER_KEYS);
  const [selectedPublication, setSelectedPublication] =
    useState<PublicationEntry | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Filter buttons (aria-pressed) update immediately; the list re-render is deferred
  // so a toggle never blocks input on a long publication list.
  const deferredFilters = useDeferredValue(filters);
  const filteredPublications = useMemo(
    () => filterPublications(publications, deferredFilters),
    [publications, deferredFilters]
  );
  // The empty state reflects the deferred list, so derive its filter flag from the same value.
  const hasActiveDeferredFilters = Object.values(deferredFilters).some(Boolean);

  const handlePublicationClick = (publication: PublicationEntry) => {
    setSelectedPublication(publication);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedPublication(null);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeading>{messages.publications}</PageHeading>
        <PublicationFilters
          filters={filters}
          onToggleFilter={toggleFilter}
          resultCount={filteredPublications.length}
          totalCount={publications.length}
        />
      </div>

      <div className="space-y-4 sm:space-y-6">
        {filteredPublications.length === 0 ? (
          <PublicationEmptyState
            hasActiveFilters={hasActiveDeferredFilters}
            onClearFilters={clearFilters}
          />
        ) : (
          <YearGroupedList
            items={filteredPublications}
            getKey={publication => publication.id}
            getYear={publication => publication.year}
            renderItem={publication => (
              <div
                className="cv-auto"
                onMouseEnter={preloadPublicationDetailModal}
                onFocus={preloadPublicationDetailModal}
              >
                <PublicationItem
                  publication={publication}
                  onClick={() => handlePublicationClick(publication)}
                />
              </div>
            )}
          />
        )}
      </div>

      {isDetailModalOpen && selectedPublication && (
        <PublicationDetailModal
          publication={selectedPublication}
          isOpen={isDetailModalOpen}
          onClose={handleCloseDetailModal}
        />
      )}
    </div>
  );
};

export default PublicationList;
