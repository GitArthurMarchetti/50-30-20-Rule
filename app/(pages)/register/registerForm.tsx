"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/app/components/local/auth/AuthField";
import AuthSubmit from "@/app/components/local/auth/AuthSubmit";
import { authService } from "@/app/lib/client/auth-service";
import { validatePasswordStrength } from "@/app/lib/client/password-validator";
import { EMAIL_REGEX, USERNAME_REGEX, VALIDATION_LIMITS } from "@/app/lib/validation-constants";

type Field = "username" | "email" | "password";

const VALIDATORS: Record<Field, (value: string) => string> = {
  username: (value) => {
    if (!value.trim()) return "Choose a username";
    return USERNAME_REGEX.test(value.trim()) ? "" : "Use only letters, numbers, spaces, - and _";
  },
  email: (value) => (EMAIL_REGEX.test(value.trim()) ? "" : "Enter an email like name@example.com"),
  password: (value) => {
    const { valid, feedback } = validatePasswordStrength(value);
    return valid ? "" : feedback[0];
  },
};

function PasswordHint({ password }: { password: string }) {
  if (!password) return <>At least 6 characters, mixing letters, numbers or symbols</>;

  const { score, valid } = validatePasswordStrength(password);
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`h-1 flex-1 rounded-full transition-colors ${
              level > score ? "bg-white/15" : valid ? "bg-[#E9B96C]" : "bg-red-300"
            }`}
          />
        ))}
      </div>
      <span>{!valid ? "Too weak" : score === 4 ? "Strong" : "Good"}</span>
    </div>
  );
}

export default function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState<Record<Field, string>>({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const bind = (field: Field) => ({
    value: values[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: "" }));
    },
    onBlur: () => {
      if (values[field]) setErrors((current) => ({ ...current, [field]: VALIDATORS[field](values[field]) }));
    },
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    const found = {
      username: VALIDATORS.username(values.username),
      email: VALIDATORS.email(values.email),
      password: VALIDATORS.password(values.password),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setIsLoading(true);
    setError("");
    const email = values.email.trim().toLowerCase();
    try {
      await authService.register({ username: values.username.trim(), email, password: values.password });
      await authService.login({ email, password: values.password });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account. Try again.");
      setIsLoading(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      <AuthField
        label="Username"
        type="text"
        autoComplete="username"
        maxLength={VALIDATION_LIMITS.username.max}
        {...bind("username")}
      />
      <AuthField label="Email" type="email" autoComplete="email" {...bind("email")} />
      <AuthField
        label="Password"
        type="password"
        autoComplete="new-password"
        maxLength={VALIDATION_LIMITS.password.max}
        hint={<PasswordHint password={values.password} />}
        {...bind("password")}
      />
      <AuthSubmit label="Create account" loadingLabel="Creating account..." isLoading={isLoading} error={error} />
      <p className="text-center text-sm text-gray-400">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-white underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
