import { BookingConflictDetector, SessionWindow } from './booking-conflict.detector';

describe('BookingConflictDetector', () => {
  describe('hasOverlap', () => {
    it('should return false when sessions are disjoint (no overlap)', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T09:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T10:00:00Z'),
          endTimeUtc: new Date('2026-06-01T11:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(false);
    });

    it('should return false when sessions only touch at boundaries (no overlap)', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T09:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T09:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(false);
    });

    it('should return true when target starts inside an existing session', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T09:00:00Z'),
          endTimeUtc: new Date('2026-06-01T11:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(true);
    });

    it('should return true when target ends inside an existing session', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T09:00:00Z'),
          endTimeUtc: new Date('2026-06-01T11:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(true);
    });

    it('should return true when target fully contains an existing session', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T09:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T11:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(true);
    });

    it('should return true when existing fully contains target', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T11:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T09:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(true);
    });

    it('should handle multiple existing and target sessions', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T09:00:00Z'),
        },
        {
          startTimeUtc: new Date('2026-06-01T11:00:00Z'),
          endTimeUtc: new Date('2026-06-01T12:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T10:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:30:00Z'),
        },
        {
          startTimeUtc: new Date('2026-06-01T13:00:00Z'),
          endTimeUtc: new Date('2026-06-01T14:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(false);
    });

    it('should return true when one of multiple target sessions overlaps with existing', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T09:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T10:00:00Z'),
          endTimeUtc: new Date('2026-06-01T10:30:00Z'),
        },
        {
          startTimeUtc: new Date('2026-06-01T08:30:00Z'),
          endTimeUtc: new Date('2026-06-01T09:30:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(true);
    });

    it('should return false with empty existing sessions', () => {
      const existing: SessionWindow[] = [];
      const target: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T09:00:00Z'),
        },
      ];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(false);
    });

    it('should return false with empty target sessions', () => {
      const existing: SessionWindow[] = [
        {
          startTimeUtc: new Date('2026-06-01T08:00:00Z'),
          endTimeUtc: new Date('2026-06-01T09:00:00Z'),
        },
      ];
      const target: SessionWindow[] = [];
      expect(BookingConflictDetector.hasOverlap(existing, target)).toBe(false);
    });
  });
});
