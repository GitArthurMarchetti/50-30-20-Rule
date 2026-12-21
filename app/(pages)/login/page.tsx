import { Suspense } from "react";
import AuthLayout from "@/app/components/local/auth/AuthLayout";
import LoginForm from "./loginForm";

export default function LoginPage() {
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to see how your month is going.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
