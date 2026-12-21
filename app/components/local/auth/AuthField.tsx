"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

interface AuthFieldProps extends Omit<ComponentProps<"input">, "id" | "className"> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

export default function AuthField({ label, error, hint, type, ...props }: AuthFieldProps) {
  const id = useId();
  const [isRevealed, setIsRevealed] = useState(false);
  const isPassword = type === "password";
  const note = error || hint;

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-gray-200">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={isPassword && isRevealed ? "text" : type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`h-12 w-full rounded-lg border bg-white/5 px-4 text-base text-white outline-none transition-colors placeholder:text-gray-500 hover:border-white/30 focus:border-[#E9B96C] focus:ring-3 focus:ring-[#E9B96C]/20 ${
            isPassword ? "pr-12" : ""
          } ${error ? "border-red-400" : "border-white/15"}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setIsRevealed((value) => !value)}
            aria-label={isRevealed ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-colors hover:text-white"
          >
            {isRevealed ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {note && (
        <div id={`${id}-note`} className={`mt-2 text-sm ${error ? "text-red-300" : "text-gray-400"}`}>
          {note}
        </div>
      )}
    </div>
  );
}
