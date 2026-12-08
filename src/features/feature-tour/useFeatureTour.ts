import { useCallback, useEffect, useState } from "react";
import { demoMode } from "../../data";
import { acknowledgeTour, shouldShowTour, writeMarker } from "./acknowledgement";

/**
 * Decides once per account whether the tour is due. `userId` is null until the account is
 * known; the check then starts right away, in parallel with loading the board.
 */
export function useFeatureTour(tour: string, userId: string | null) {
  const [due, setDue] = useState<{ userId: string; show: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    // Local demo only: ?tour shows the tour again for clicking through.
    if (demoMode && new URLSearchParams(window.location.search).has("tour")) writeMarker(tour, userId, null);
    let alive = true;
    void shouldShowTour(tour, userId).then((show) => {
      if (alive) setDue({ userId, show });
    });
    return () => {
      alive = false;
    };
  }, [tour, userId]);

  const acknowledge = useCallback(() => {
    if (!userId) return;
    setDue({ userId, show: false });
    void acknowledgeTour(tour, userId);
  }, [tour, userId]);

  return { show: Boolean(userId && due?.userId === userId && due.show), acknowledge };
}
