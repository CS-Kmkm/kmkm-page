/**
 * UpdatesList - Component for displaying a list of updates
 * Refactored to use generic ListItem and Modal components with English labels
 */

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { UpdatesListProps, UpdateItem } from '@/types';
import { ListItem } from './ListItem';
import { getUpdateCategoryConfig } from '@/lib/constants/categories';
import { tokens } from '@/lib/theme/tokens';
import { localizeHref, useI18n } from '@/lib/i18n';
import { formatShortDate as formatDate } from '@/utils/dateUtils';

const UpdateModal = dynamic(() => import('./UpdateModal'), { ssr: false });

// Warm the modal chunk on hover/focus so the first click opens it without a download wait.
const preloadUpdateModal = () => { void import('./UpdateModal'); };

export default function UpdatesList({ 
  updates, 
  maxItems = 5,
  showScrollable = false,
  autoFitToViewport = false,
  moreItemsHref,
  className = ''
}: UpdatesListProps & { showScrollable?: boolean; className?: string }) {
  const { locale, messages } = useI18n();
  const [selectedUpdate, setSelectedUpdate] = useState<UpdateItem | null>(null);
  const [autoFitItems, setAutoFitItems] = useState(() => Math.max(1, maxItems));
  const [measurementLimit, setMeasurementLimit] = useState(() => Math.max(2, maxItems + 1));
  const [fitPending, setFitPending] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const measurementRef = useRef<HTMLDivElement | null>(null);
  const moreMessageMeasureRef = useRef<HTMLDivElement | null>(null);
  const isAutoFitEnabled = autoFitToViewport && !showScrollable;

  // Sort updates by date (newest first)
  const sortedUpdates = useMemo(() => [...updates]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [updates]);
  const hasUpdates = sortedUpdates.length > 0;

  const calculateAutoFitItems = useCallback(() => {
    if (!isAutoFitEnabled || sortedUpdates.length === 0) return;

    const listElement = listRef.current;
    const measurementElement = measurementRef.current;
    if (!listElement || !measurementElement) return;

    const measuredItems = Array.from(
      measurementElement.querySelectorAll<HTMLElement>('[data-update-measure-item]')
    );
    if (measuredItems.length === 0) return;

    const listTop = listElement.getBoundingClientRect().top;
    const viewportHeight = window.innerHeight;
    const bottomPadding = 16;
    const availableHeight = Math.max(0, viewportHeight - listTop - bottomPadding);
    const gap = Number.parseFloat(window.getComputedStyle(listElement).rowGap || '0') || 0;
    const moreMessageHeight = moreMessageMeasureRef.current
      ? moreMessageMeasureRef.current.getBoundingClientRect().height
      : 0;
    const moreMessageMargin = moreMessageMeasureRef.current
      ? Number.parseFloat(window.getComputedStyle(moreMessageMeasureRef.current).marginTop || '0') || 0
      : 0;
    const hiddenMessageHeight = moreMessageHeight + moreMessageMargin;

    let nextCount = 1;
    let accumulatedHeight = 0;

    for (let index = 0; index < measuredItems.length; index += 1) {
      const itemHeight = measuredItems[index].getBoundingClientRect().height;
      const candidateHeight = accumulatedHeight + (index > 0 ? gap : 0) + itemHeight;
      const hiddenItemsHeight = index + 1 < sortedUpdates.length ? hiddenMessageHeight : 0;

      if (candidateHeight + hiddenItemsHeight <= availableHeight || index === 0) {
        accumulatedHeight = candidateHeight;
        nextCount = index + 1;
      } else {
        break;
      }
    }

    // Measure only a prefix initially. Expand until the viewport is filled, keeping
    // one real overflow item so resize/font changes retain the same fitting rule.
    if (nextCount === measuredItems.length && measuredItems.length < sortedUpdates.length) {
      setFitPending(true);
      setMeasurementLimit(limit => Math.max(limit, Math.min(sortedUpdates.length, measuredItems.length * 2)));
      return;
    }
    setFitPending(false);

    setAutoFitItems((currentCount) => (
      currentCount === nextCount ? currentCount : nextCount
    ));
  }, [isAutoFitEnabled, sortedUpdates.length]);

  useEffect(() => {
    if (!isAutoFitEnabled) return;
    calculateAutoFitItems();
  }, [calculateAutoFitItems, isAutoFitEnabled, measurementLimit, sortedUpdates]);

  useEffect(() => {
    // The section and measurement nodes only mount once there is something to list,
    // so re-attach the observer when updates go from empty to non-empty.
    if (!isAutoFitEnabled || !hasUpdates) return;

    let cancelled = false;
    let frameId: number | null = null;
    const scheduleCalculate = () => {
      if (cancelled || frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        if (!cancelled) calculateAutoFitItems();
      });
    };

    // The initial observation is coalesced into the same rAF as any other trigger,
    // so it is cheap to keep and never drops a resize that lands before it.
    const resizeObserver = new ResizeObserver(scheduleCalculate);

    if (sectionRef.current) resizeObserver.observe(sectionRef.current);
    if (measurementRef.current) resizeObserver.observe(measurementRef.current);
    if (moreMessageMeasureRef.current) resizeObserver.observe(moreMessageMeasureRef.current);

    window.addEventListener('resize', scheduleCalculate);
    window.addEventListener('orientationchange', scheduleCalculate);
    document.fonts?.ready.then(scheduleCalculate).catch(() => undefined);

    return () => {
      cancelled = true;
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleCalculate);
      window.removeEventListener('orientationchange', scheduleCalculate);
    };
  }, [calculateAutoFitItems, hasUpdates, isAutoFitEnabled]);

  if (!hasUpdates) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <p className={tokens.text.muted}>{messages.noUpdatesAvailable}</p>
      </div>
    );
  }

  const visibleItemCount = isAutoFitEnabled ? autoFitItems : maxItems;

  // Display logic: show a compact subset unless scrollable display is explicitly requested
  const displayUpdates = showScrollable ? sortedUpdates : sortedUpdates.slice(0, visibleItemCount);
  const hiddenUpdateCount = updates.length - displayUpdates.length;
  const localizedCategory = (category: UpdateItem['category']) => {
    const config = getUpdateCategoryConfig(category);
    const label = category === 'career'
      ? messages.affiliation
      : category === 'development'
        ? (locale === 'en' ? 'Development' : '開発')
        : category === 'publication'
          ? messages.publication
          : category === 'award'
            ? messages.award
            : messages.other;
    return { ...config, label, ariaLabel: messages.categoryLabel(label) };
  };

  return (
    <>
      <section ref={sectionRef} className={`relative ${className}`} aria-labelledby="updates-heading" data-update-fit={isAutoFitEnabled ? (fitPending ? 'pending' : 'settled') : undefined}>
        <h2
          id="updates-heading"
          className={`text-lg sm:text-xl font-bold ${tokens.text.primary} mb-2`}
        >
          {messages.latestUpdates}
        </h2>

        <div
          ref={listRef}
          className={`space-y-1.5 ${showScrollable ? 'max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 hover:scrollbar-thumb-gray-400' : ''}`}
          style={showScrollable ? { scrollbarWidth: 'thin' } : undefined}
        >
          {displayUpdates.map((update) => {
            const categoryConfig = localizedCategory(update.category);
            
            return (
              <div
                key={update.id}
                data-visible-update-item
                onMouseEnter={preloadUpdateModal}
                onFocus={preloadUpdateModal}
              >
                <ListItem
                  title={update.title}
                  className="p-1.5 sm:p-2"
                  compact
                  meta={
                    <time dateTime={update.date}>
                      {formatDate(update.date, locale)}
                    </time>
                  }
                  badge={{
                    label: categoryConfig.label,
                    variant: categoryConfig.variant,
                    icon: categoryConfig.icon,
                    ariaLabel: categoryConfig.ariaLabel,
                  }}
                  onClick={() => setSelectedUpdate(update)}
                />
              </div>
            );
          })}
        </div>

        {isAutoFitEnabled && (
          <>
            <div
              ref={measurementRef}
              aria-hidden="true"
              className="pointer-events-none invisible absolute left-0 top-0 -z-10 h-0 w-full space-y-1.5 overflow-hidden"
            >
              {sortedUpdates.slice(0, measurementLimit).map((update) => {
                const categoryConfig = localizedCategory(update.category);

                return (
                  <div key={update.id} data-update-measure-item>
                    <ListItem
                      title={update.title}
                      titleId={`measure-update-${update.id}`}
                      className="p-1.5 sm:p-2"
                      compact
                      meta={
                        <time dateTime={update.date}>
                          {formatDate(update.date, locale)}
                        </time>
                      }
                      badge={{
                        label: categoryConfig.label,
                        variant: categoryConfig.variant,
                        icon: categoryConfig.icon,
                        ariaLabel: categoryConfig.ariaLabel,
                      }}
                      onClick={() => undefined}
                    />
                  </div>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none invisible absolute left-0 top-0 -z-10 h-0 w-full overflow-hidden"
            >
              <div ref={moreMessageMeasureRef} className="mt-3 text-center">
                <p className={`text-sm ${tokens.text.muted}`}>
                  {messages.moreItems(sortedUpdates.length)}
                </p>
              </div>
            </div>
          </>
        )}

        {!showScrollable && hiddenUpdateCount > 0 && (
          <div className="mt-3 text-center" data-visible-update-more>
            {moreItemsHref ? (
              <Link
                href={localizeHref(moreItemsHref, locale)}
                className={`inline-flex rounded-md px-2 py-1 text-sm ${tokens.text.muted} hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900`}
                aria-label={messages.viewMoreUpdates(hiddenUpdateCount)}
              >
                {messages.moreItems(hiddenUpdateCount)}
              </Link>
            ) : (
              <p className={`text-sm ${tokens.text.muted}`}>
                {messages.moreItems(hiddenUpdateCount)}
              </p>
            )}
          </div>
        )}
      </section>

      {selectedUpdate && (
        <UpdateModal
          update={selectedUpdate}
          onClose={() => setSelectedUpdate(null)}
          locale={locale}
        />
      )}
    </>
  );
}
