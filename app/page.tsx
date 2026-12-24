import Experience from "@/components/Experience";
import LockedLanding from "@/components/LockedLanding";
import { isBeforeRelease, getRemainingSeconds } from "@/lib/releaseGate";

export const dynamic = "force-dynamic";

export default function Home() {
  if (isBeforeRelease()) {
    return (
      <main className="min-h-screen bg-black">
        <LockedLanding initialRemainingSeconds={getRemainingSeconds()} />
      </main>
    );
  }
  return <main className="min-h-screen bg-black"><Experience /></main>;
}
