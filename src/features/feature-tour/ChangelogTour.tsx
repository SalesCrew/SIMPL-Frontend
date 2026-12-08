import FeatureTourDialog from "./FeatureTourDialog";
import { changelogTour } from "./tours";

/** Lazy entry for the „Was ist neu“ tour, so its pictures and styles load only when it is due. */
export default function ChangelogTour({ onDone }: { onDone: () => void }) {
  return <FeatureTourDialog tour={changelogTour} onDone={onDone} />;
}
