import Wrapped from "@/components/Wrapped";
import { AS_OF } from "@/lib/wrapped";

export default function WrappedPage() {
  return (
    <div className="max-w-xl mx-auto">
      <h1 className="font-display text-3xl">Holiday Wrapped</h1>
      <p className="text-sm text-muted mb-4">{AS_OF}</p>
      <Wrapped />
    </div>
  );
}
