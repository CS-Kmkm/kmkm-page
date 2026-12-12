'use client';

import type { UpdateItem } from '@/types';
import { tokens } from '@/lib/theme/tokens';
import { Modal } from './Modal';
import LinkedPublicationTitles from './LinkedPublicationTitles';
import { formatShortDate } from '@/utils/dateUtils';

export default function UpdateModal({
  update,
  onClose,
  locale,
}: {
  update: UpdateItem | null;
  onClose: () => void;
  locale: 'ja' | 'en';
}) {
  if (!update) return null;

  return (
    <Modal
      isOpen={!!update}
      onClose={onClose}
      title={update.title}
      description={update.description}
    >
      {/* Date and Category */}
      <div className="flex items-center gap-3 mb-4">
        <time
          dateTime={update.date}
          className={`text-sm ${tokens.text.muted} font-medium`}
        >
          {formatShortDate(update.date, locale)}
        </time>
      </div>

      {/* Description */}
      <div className={`${tokens.text.secondary} leading-relaxed whitespace-pre-line`}>
        <LinkedPublicationTitles text={update.description} links={update.publicationLinks} />
      </div>
    </Modal>
  );
}
