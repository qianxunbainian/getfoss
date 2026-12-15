import { getSettings } from "@/lib/admin/settings";

/** Site-wide announcement bar, switched and written from Admin → Site. */
export async function AnnouncementBar() {
  const s = await getSettings();
  if (!s.announcementOn || !s.announcement) return null;
  const inner = (
    <>
      <em>Notice</em>
      <span>{s.announcement}</span>
    </>
  );
  return (
    <aside className="announce-bar" aria-label="Announcement">
      {s.announcementUrl ? (
        <a href={s.announcementUrl} target="_blank" rel="noopener noreferrer">{inner}</a>
      ) : (
        <div>{inner}</div>
      )}
    </aside>
  );
}
