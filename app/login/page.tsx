import { Suspense } from "react";
import LoginUI from "../../components/screens/login";

export default function Login() {
  // LoginUI reads ?next= with useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense>
      <LoginUI />
    </Suspense>
  );
}
