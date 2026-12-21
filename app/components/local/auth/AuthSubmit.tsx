interface AuthSubmitProps {
  label: string;
  loadingLabel: string;
  isLoading: boolean;
  error: string;
}

export default function AuthSubmit({ label, loadingLabel, isLoading, error }: AuthSubmitProps) {
  return (
    <>
      {error && (
        <p role="alert" className="rounded-lg bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isLoading}
        className="h-12 w-full cursor-pointer rounded-lg bg-[#E9B96C] font-semibold text-[#16191E] outline-none transition-colors hover:bg-[#F3CB87] focus-visible:ring-3 focus-visible:ring-[#E9B96C]/40 disabled:cursor-wait disabled:opacity-60"
      >
        {isLoading ? loadingLabel : label}
      </button>
    </>
  );
}
