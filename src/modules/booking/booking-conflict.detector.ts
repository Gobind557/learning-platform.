export interface SessionWindow {
  startTimeUtc: Date;
  endTimeUtc: Date;
}

export class BookingConflictDetector {
  static hasOverlap(existingSessions: SessionWindow[], targetSessions: SessionWindow[]): boolean {
    return existingSessions.some((existing) =>
      targetSessions.some(
        (target) => existing.startTimeUtc < target.endTimeUtc && existing.endTimeUtc > target.startTimeUtc,
      ),
    );
  }
}
