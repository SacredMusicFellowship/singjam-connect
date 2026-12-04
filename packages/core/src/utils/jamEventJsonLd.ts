import { jamPreviewPlace } from "./jamPreviewText";

export const SMF_ORGANIZATION = {
  "@type": "Organization",
  name: "Sacred Music Fellowship",
  url: "https://sacredmusicfellowship.org/",
} as const;

type JamForEvent = {
  name: string | null;
  visibility: string;
  starts_at: string | null;
  ends_at: string | null;
  neighborhood: string | null;
  full_address: string | null;
  notes: string | null;
  image_url: string | null;
  tickets_url: string | null;
};

type TicketTier = { price_cents: number; currency: string };

function money(cents: number) {
  return (cents / 100).toFixed(2);
}

function offers(tiers: TicketTier[], ticketsUrl: string | null, url: string) {
  if (tiers.length > 0) {
    const prices = tiers.map((t) => t.price_cents);
    const low = Math.min(...prices);
    const high = Math.max(...prices);
    const priceCurrency = tiers[0].currency.toUpperCase();
    return low === high
      ? { "@type": "Offer", url, price: money(low), priceCurrency }
      : { "@type": "AggregateOffer", url, lowPrice: money(low), highPrice: money(high), priceCurrency, offerCount: tiers.length };
  }
  if (ticketsUrl) return { "@type": "Offer", url: ticketsUrl };
  return undefined;
}

/**
 * schema.org Event for a jam page, so search engines and AI assistants can read
 * when and where it is without running the page's JavaScript. The place comes
 * from jamPreviewPlace, so a community jam never gives its street address.
 */
export function jamEventJsonLd(jam: JamForEvent, url: string, tiers: TicketTier[] = []) {
  if (!jam.starts_at || !jam.name) return null;
  const place = jamPreviewPlace(jam);
  const description = jam.notes?.trim();
  const offer = offers(tiers, jam.tickets_url, url);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: jam.name,
    url,
    startDate: jam.starts_at,
    ...(jam.ends_at ? { endDate: jam.ends_at } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(place && place !== "Location TBD"
      ? { location: { "@type": "Place", name: jam.neighborhood ?? place, address: place } }
      : {}),
    ...(description ? { description: description.length > 500 ? `${description.slice(0, 497)}…` : description } : {}),
    ...(jam.image_url ? { image: [jam.image_url] } : {}),
    ...(jam.visibility === "official" ? { organizer: SMF_ORGANIZATION } : {}),
    ...(offer ? { offers: offer } : {}),
  };
}
