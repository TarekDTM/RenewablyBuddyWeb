import { Suspense } from "react";
import ActivateUI from "./ActivateUI";

export default function ActivatePage() {
  // ActivateUI reads ?token= with useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense>
      <ActivateUI />
    </Suspense>
  );
}
