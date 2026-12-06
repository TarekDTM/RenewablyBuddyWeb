import { Suspense } from "react";
import ResetPasswordUI from "./ResetPasswordUI";

export default function ResetPasswordPage() {
  // ResetPasswordUI reads ?token= with useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense>
      <ResetPasswordUI />
    </Suspense>
  );
}
