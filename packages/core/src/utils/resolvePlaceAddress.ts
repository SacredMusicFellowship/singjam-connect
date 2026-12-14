/**
 * The full street address for a place the user picked from Google's
 * autocomplete, so a venue is saved as "The Starry Plough Pub, 3101 Shattuck
 * Ave, Berkeley, CA 94705, USA" rather than the suggestion's own text, which
 * for a business leaves out the street number ("…, Shattuck Avenue, …").
 *
 * The venue name is kept in front when the formatted address doesn't already
 * start with it, so the map and the Maps link still find the venue. Any failure
 * (network, a key without Place Details enabled, no formattedAddress) returns
 * `fallback` — today's behaviour — rather than blocking the pick.
 */
// Search suggestions spell street types out ("4799 Telegraph Avenue") while
// the formatted address abbreviates them ("4799 Telegraph Ave"), so both are
// shortened the same way before checking whether the address already starts
// with the picked text.
const STREET_TYPES: Record<string, string> = {
  avenue: "ave", street: "st", road: "rd", boulevard: "blvd", drive: "dr", lane: "ln",
  court: "ct", place: "pl", terrace: "ter", parkway: "pkwy", highway: "hwy", square: "sq",
  north: "n", south: "s", east: "e", west: "w",
};

function normalizeStreet(text: string): string {
  return text
    .toLowerCase()
    .replace(/\./g, "")
    .split(/\s+/)
    .map((word) => STREET_TYPES[word] ?? word)
    .join(" ");
}

function sameStreetStart(formatted: string, mainText: string): boolean {
  return normalizeStreet(formatted).startsWith(normalizeStreet(mainText));
}

export async function resolvePlaceAddress({
  placeId,
  mainText,
  fallback,
  apiKey,
  fetchImpl = fetch,
}: {
  placeId: string;
  mainText: string;
  fallback: string;
  apiKey: string;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  try {
    const res = await fetchImpl(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": "formattedAddress" },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    const raw: unknown = json?.formattedAddress;
    if (typeof raw !== "string" || !raw.trim()) return fallback;
    // Parks and other places without a street number of their own come back
    // with a Plus Code in front ("VPG6+FR4, 1300 Rose St, …").
    const formatted = raw.replace(/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}(\s[^,]*)?,\s*/i, "");
    return sameStreetStart(formatted, mainText) ? formatted : `${mainText}, ${formatted}`;
  } catch {
    return fallback;
  }
}
