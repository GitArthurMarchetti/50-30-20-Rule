"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthField from "@/app/components/local/auth/AuthField";
import AuthSubmit from "@/app/components/local/auth/AuthSubmit";
import { authService } from "@/app/lib/client/auth-service";
import { EMAIL_REGEX } from "@/app/lib/validation-constants";

const REMEMBERED_EMAIL = "rememberedEmail";

// Only paths of this site: a link such as /login?next=//evil.com must not send people elsewhere.
function safePath(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}

export default function LoginForm() {
  const router = useRouter();
  const next = safePath(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    try {
      setEmail(localStorage.getItem(REMEMBERED_EMAIL) ?? "");
    } catch {
      // Storage can be blocked by the browser; remembering the email is optional.
    }
  }, []);

  const checkEmail = () => {
    const message = EMAIL_REGEX.test(email.trim()) ? "" : "Enter an email like name@example.com";
    setEmailError(message);
    return !message;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isLoading || !checkEmail()) return;
    if (!password) {
      setError("Enter your password");
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      await authService.login({ email: email.trim(), password });
      try {
        localStorage.setItem(REMEMBERED_EMAIL, email.trim().toLowerCase());
      } catch {
        // See above.
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Try again.");
      setIsLoading(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <AuthField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setEmailError("");
        }}
        onBlur={() => email && checkEmail()}
        error={emailError}
      />
      <AuthField
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <AuthSubmit label="Sign in" loadingLabel="Signing in..." isLoading={isLoading} error={error} />
      <p className="text-center text-sm text-gray-400">
        New here?{" "}
        <Link href="/register" className="font-medium text-white underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
