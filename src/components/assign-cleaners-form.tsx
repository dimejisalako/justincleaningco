"use client";

import { useActionState } from "react";
import { assignCleanersAction } from "@/app/dimeji/actions";
import { CLEANERS_PER_VISIT } from "../../config/site";
import type { FormState } from "@/lib/validation";

const idle: FormState = { status: "idle" };

/** Owner picks the cleaners for a visit. Only active cleaners are offered. */
export function AssignCleanersForm({
  bookingId,
  cleaners,
  currentIds,
}: {
  bookingId: string;
  cleaners: { id: string; name: string }[];
  currentIds: string[];
}) {
  const [state, action, pending] = useActionState(assignCleanersAction, idle);
  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <div className="flex flex-wrap items-end gap-2">
        {Array.from({ length: CLEANERS_PER_VISIT }, (_, i) => (
          <label key={i} className="text-sm">
            <span className="block text-navy-600">Cleaner {i + 1}</span>
            <select
              name="cleanerId"
              required
              defaultValue={currentIds[i] ?? ""}
              className="mt-1 min-h-[40px] rounded-lg border border-navy-100 bg-white px-2 py-1"
            >
              <option value="" disabled>
                Choose
              </option>
              {cleaners.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button type="submit" disabled={pending} className="btn-secondary min-h-[40px] px-4 py-2 text-sm">
          {pending ? "Saving…" : "Assign"}
        </button>
      </div>
      {state.status === "error" ? <p className="text-sm text-red-600">{state.message}</p> : null}
      {state.status === "success" ? <p className="text-sm text-teal-700">{state.message}</p> : null}
    </form>
  );
}
