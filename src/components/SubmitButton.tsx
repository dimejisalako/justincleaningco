"use client";

import { useFormStatus } from "react-dom";

/**
 * Submit button that disables itself while the form is sending.
 * Uses the form's pending state, so it must be placed inside a <form>.
 */
export function SubmitButton({
  children,
  pendingText = "Please wait…",
  className = "btn-primary w-full",
  disabled = false,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const blocked = pending || disabled;
  return (
    <button type="submit" className={className} disabled={blocked} aria-disabled={blocked}>
      {pending ? pendingText : children}
    </button>
  );
}
