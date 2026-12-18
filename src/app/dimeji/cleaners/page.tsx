import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin-ui";
import { TextField } from "@/components/fields";
import { addCleanerAction, toggleCleanerAction, updateCleanerPhotoAction } from "@/app/dimeji/actions";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Cleaners", robots: { index: false, follow: false } };

export default async function AdminCleanersPage() {
  if (!(await isAdmin())) redirect("/dimeji");
  const cleaners = await db.cleaner.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] });
  const activeCount = cleaners.filter((c) => c.active).length;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <h1 className="text-3xl font-extrabold text-navy">Cleaners</h1>
      <AdminNav current="cleaners" />

      <p className="text-navy-600">
        You assign two active cleaners to each visit from the Bookings page. Only cleaners who are free at that time are offered.
        {activeCount < 2 ? " You need at least two active cleaners before bookings can be confirmed." : ""}
      </p>

      <section className="card space-y-4">
        <h2 className="text-xl font-bold text-navy">Add a cleaner</h2>
        <p className="text-sm text-navy-600">
          Photos help clients recognise their cleaners. Paste a link to a photo that starts with https://.
        </p>
        <form action={addCleanerAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <TextField name="name" label="Name (for example, Dana L.)" maxLength={60} required />
          <TextField name="photoUrl" label="Photo link (optional)" maxLength={500} />
          <button type="submit" className="btn-teal min-h-[44px]">Add cleaner</button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-navy">Team</h2>
        {cleaners.length === 0 ? (
          <p className="card text-navy-600">No cleaners yet.</p>
        ) : (
          <ul className="card divide-y divide-navy-100 p-0">
            {cleaners.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-semibold text-navy">{c.name}</p>
                  <p className="text-sm text-navy-600">{c.active ? "Active: can be matched to visits" : "Inactive: not matched to new visits"}</p>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <form action={updateCleanerPhotoAction} className="flex items-end gap-2">
                    <input type="hidden" name="cleanerId" value={c.id} />
                    <label className="text-sm">
                      <span className="block text-navy-600">Photo link</span>
                      <input
                        name="photoUrl"
                        type="url"
                        defaultValue={c.photoUrl ?? ""}
                        maxLength={500}
                        placeholder="https://…"
                        className="input mt-1"
                      />
                    </label>
                    <button type="submit" className="btn-secondary min-h-[40px] px-4 py-2 text-sm">Save photo</button>
                  </form>
                  <form action={toggleCleanerAction}>
                    <input type="hidden" name="cleanerId" value={c.id} />
                    <button type="submit" className="btn-secondary min-h-[40px] px-4 py-2 text-sm">
                      {c.active ? "Deactivate" : "Reactivate"}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
