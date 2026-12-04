"use client";

import { useState, useEffect } from "react";

type Props = {
  iso: string;
  timezone?: string | null;
  options?: Intl.DateTimeFormatOptions;
};

function timeText(iso: string, timezone: string | null | undefined, options: Intl.DateTimeFormatOptions | undefined, locale?: string) {
  const tz = timezone ?? undefined;
  return new Date(iso).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    ...(tz ? { timeZone: tz, timeZoneName: "short" } : {}),
    ...options,
  });
}

function dateText(iso: string, timezone: string | null | undefined, options: Intl.DateTimeFormatOptions | undefined, locale?: string) {
  const tz = timezone ?? undefined;
  return new Date(iso).toLocaleDateString(locale, {
    ...(tz ? { timeZone: tz } : {}),
    ...options,
  });
}

// With a venue time zone the server can already say when it is, so the text is
// in the HTML for crawlers that never run JavaScript; it is in US English there
// and switches to the viewer's own locale once mounted. Without one, the server
// (in UTC) would show the wrong day, so it waits for the browser.
// suppressHydrationWarning: browsers' Intl data can differ from Node's in small
// ways (the space before "PM"), and the effect corrects the text anyway.
export function FormattedTime({ iso, timezone, options }: Props) {
  const [text, setText] = useState<string | null>(() => (timezone ? timeText(iso, timezone, options, "en-US") : null));

  useEffect(() => {
    setText(timeText(iso, timezone, options));
  }, [iso, timezone]);

  if (!text) return null;
  return <time dateTime={iso} suppressHydrationWarning>{text}</time>;
}

export function FormattedDate({ iso, timezone, options }: Props) {
  const [text, setText] = useState<string | null>(() => (timezone ? dateText(iso, timezone, options, "en-US") : null));

  useEffect(() => {
    setText(dateText(iso, timezone, options));
  }, [iso, timezone]);

  if (!text) return null;
  return <time dateTime={iso} suppressHydrationWarning>{text}</time>;
}
