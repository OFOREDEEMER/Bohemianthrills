import Link from "next/link";
import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="font-display text-3xl text-[var(--color-text-primary)]">
        Sign in
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
        Email or username, plus password.
      </p>
      <SignInForm />
      <p className="mt-8 text-center text-sm text-[var(--color-text-secondary)]">
        No account?{" "}
        <Link
          href="/sign-up"
          className="text-[var(--color-brand-primary)] hover:underline"
        >
          Join
        </Link>
      </p>
    </div>
  );
}
