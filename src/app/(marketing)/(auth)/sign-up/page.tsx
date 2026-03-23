import Link from "next/link";
import { SignUpForm } from "./sign-up-form";

export default function SignUpPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="font-display text-3xl text-[var(--color-text-primary)]">
        Join
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
        Create your account — signal-first.
      </p>
      <SignUpForm />
      <p className="mt-8 text-center text-sm text-[var(--color-text-secondary)]">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="text-[var(--color-brand-primary)] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
