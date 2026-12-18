/* Shows the cleaners on a visit with their photos, so clients know who is coming. */
export function CleanerCards({
  cleaners,
}: {
  cleaners: { name: string; photoUrl: string | null }[];
}) {
  if (cleaners.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-4">
      {cleaners.map((c) => (
        <li key={c.name} className="flex items-center gap-3">
          {c.photoUrl ? (
            // Owner-provided https links, so no image optimisation is needed.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.photoUrl} alt={c.name} className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-lg font-bold text-teal-700"
            >
              {c.name.charAt(0)}
            </span>
          )}
          <span className="font-semibold text-navy">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}
