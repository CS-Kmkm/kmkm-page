import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventCategory, type EventEntry } from '@/types';
import { filterEvents, getEvents, getTimelineEvents, validateDataIntegrity } from '../index';

const event = (overrides: Partial<EventEntry>): EventEntry => ({
  id: 'event',
  title: 'Event',
  description: 'Description',
  date: '2026-05-21',
  year: 2026,
  category: EventCategory.EVENT,
  displayDate: '2026-05-21',
  ...overrides,
});

const noFilters = {
  showAffiliation: false,
  showPublication: false,
  showEvent: false,
  showInternship: false,
  showAward: false,
  showOther: false,
};

describe('data filtering', () => {
  it('validates the checked-in data and generated events/updates', () => {
    expect(validateDataIntegrity()).toEqual({ isValid: true, errors: [] });
  });

  it('uses an award announcement URL as the related link for its event', () => {
    const awardEvent = getEvents().find(item => item.id === 'award-pub-003-0');

    expect(awardEvent?.relatedLinks).toEqual(['https://axies.jp/news/6554/']);
  });

  describe('publication presentation status', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      ['pub-group-pub-010-pub-011', '2026-12-09T12:00:00+09:00', '2026-12-10T00:00:00+09:00'],
      ['pub-group-pub-008-pub-009', '2026-12-03T12:00:00+09:00', '2026-12-04T00:00:00+09:00'],
    ])('switches %s from upcoming to presented after its date', (id, beforeOrOn, after) => {
      vi.useFakeTimers();

      vi.setSystemTime(new Date(beforeOrOn));
      const upcoming = getEvents().find(item => item.id === id);
      expect(upcoming?.title).toContain('論文発表予定');
      expect(upcoming?.description).toContain('発表予定');

      vi.setSystemTime(new Date(after));
      const presented = getEvents().find(item => item.id === id);
      expect(presented?.title).not.toContain('予定');
      expect(presented?.description).not.toContain('予定');
    });

    it('drops the scheduled wording from per-paper descriptions after the date', () => {
      vi.useFakeTimers();

      vi.setSystemTime(new Date('2026-12-09T12:00:00+09:00'));
      const upcoming = getTimelineEvents().find(item => item.id === 'timeline-pub-pub-011');
      expect(upcoming?.title).toContain('論文発表予定');
      expect(upcoming?.description).toContain('発表予定');

      vi.setSystemTime(new Date('2026-12-10T00:00:00+09:00'));
      const presented = getTimelineEvents().find(item => item.id === 'timeline-pub-pub-011');
      expect(presented?.title).not.toContain('予定');
      expect(presented?.description).toBe(
        '学内文書群を活用した生成AIによる研究データ管理ガイドラインの生成を第一著者として発表',
      );
    });
  });

  it.each([
    ['career-start-career-001', '名古屋大学大学院 情報学研究科 知能システム学専攻 入学'],
    ['career-start-career-000', '東海国立大学機構 情報環境部 技術補佐員として勤務開始'],
  ])('uses an appropriate career start label for %s', (id, expectedTitle) => {
    const careerEvent = getEvents().find(item => item.id === id);

    expect(careerEvent?.title).toBe(expectedTitle);
  });

  it('returns all events when no filters are active', () => {
    const events = [
      event({ id: 'affiliation', category: EventCategory.AFFILIATION }),
      event({ id: 'publication', category: EventCategory.PUBLICATION }),
    ];

    expect(filterEvents(events, noFilters)).toEqual(events);
  });

  it('filters events by selected categories', () => {
    const events = [
      event({ id: 'affiliation', category: EventCategory.AFFILIATION }),
      event({ id: 'publication', category: EventCategory.PUBLICATION }),
      event({ id: 'award', category: EventCategory.AWARD }),
      event({ id: 'other', category: EventCategory.OTHER }),
    ];

    expect(filterEvents(events, {
      ...noFilters,
      showPublication: true,
      showAward: true,
    }).map(item => item.id)).toEqual(['publication', 'award']);
  });
});
