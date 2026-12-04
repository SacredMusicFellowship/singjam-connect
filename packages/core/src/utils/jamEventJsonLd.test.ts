import { describe, it, expect } from "vitest";
import { jamEventJsonLd } from "./jamEventJsonLd";

const URL = "https://singjam.org/jam/abc123";

const official = {
  name: "SingJam at the Starry Plough",
  visibility: "official",
  starts_at: "2026-12-14T22:00:00Z",
  ends_at: "2026-12-15T01:00:00Z",
  neighborhood: "Berkeley, CA",
  full_address: "3101 Shattuck Ave., Berkeley, CA 94705, USA",
  notes: "Come sing!",
  image_url: "https://example.test/poster.jpg",
  tickets_url: null,
};

describe("jamEventJsonLd", () => {
  it("describes an official event with its address, organizer and price", () => {
    const ld = jamEventJsonLd(official, URL, [{ price_cents: 1500, currency: "usd" }]);
    expect(ld).toMatchObject({
      "@type": "Event",
      name: "SingJam at the Starry Plough",
      startDate: "2026-12-14T22:00:00Z",
      endDate: "2026-12-15T01:00:00Z",
      location: { "@type": "Place", name: "Berkeley, CA", address: "3101 Shattuck Ave., Berkeley, CA 94705" },
      organizer: { name: "Sacred Music Fellowship" },
      offers: { "@type": "Offer", price: "15.00", priceCurrency: "USD", url: URL },
      image: ["https://example.test/poster.jpg"],
    });
  });

  it("gives a price range when tiers differ", () => {
    const ld = jamEventJsonLd(official, URL, [
      { price_cents: 2000, currency: "usd" },
      { price_cents: 1500, currency: "usd" },
    ]);
    expect(ld?.offers).toMatchObject({ "@type": "AggregateOffer", lowPrice: "15.00", highPrice: "20.00", offerCount: 2 });
  });

  it("points at an outside ticket link when there are no tiers", () => {
    const ld = jamEventJsonLd({ ...official, tickets_url: "https://tickets.example.test/x" }, URL);
    expect(ld?.offers).toEqual({ "@type": "Offer", url: "https://tickets.example.test/x" });
  });

  it("never gives a community jam's street address or names its host", () => {
    const ld = jamEventJsonLd({ ...official, visibility: "community" }, URL);
    expect(JSON.stringify(ld)).not.toContain("Shattuck");
    expect(ld?.location).toEqual({ "@type": "Place", name: "Berkeley, CA", address: "Berkeley, CA" });
    expect(ld).not.toHaveProperty("organizer");
  });

  it("leaves out a location still to be decided", () => {
    const ld = jamEventJsonLd({ ...official, full_address: "TBD" }, URL);
    expect(ld).not.toHaveProperty("location");
  });

  it("is null without a start time", () => {
    expect(jamEventJsonLd({ ...official, starts_at: null }, URL)).toBeNull();
  });
});
