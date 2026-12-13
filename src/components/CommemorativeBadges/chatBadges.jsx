import { BadgeImage, formatSerial } from "./badgeUtils";
import { xmasAssetUrl } from "../../utils/assetUrl";

// Insignias conmemorativas del autor junto a su nick en los chats (el back las manda en
// cada mensaje como badges: [{ key, serial }], Fundador primero).
const BADGE_META = {
  founder: { title: "Fundador" },
  first_christmas_2026: { title: "Primera Navidad" },
};

export default function ChatBadges({ badges, size = "w-[18px] h-[18px]" }) {
  if (!Array.isArray(badges) || badges.length === 0) return null;
  return (
    <>
      {badges.map((b) => {
        const meta = BADGE_META[b.key] || BADGE_META.first_christmas_2026;
        const title = `${meta.title} ${formatSerial(b.serial)}`;
        return (
          <span key={b.key} title={title} className="inline-flex shrink-0">
            <BadgeImage
              badgeKey={b.key}
              src={xmasAssetUrl(b.key === "founder" ? "badge_founder" : "badge_first_christmas_2026")}
              alt={title}
              className={`${size} inline-block object-contain`}
            />
          </span>
        );
      })}
    </>
  );
}
