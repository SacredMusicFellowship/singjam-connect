/** Text to share with a link: the words, then the link on its own line. */
export function shareMessage(text: string, url: string): string {
  return `${text}\n${url}`;
}

/** "Holiday Jam · Sat, Dec 20, 8:00 PM": the jam's name and, when set, its formatted time. */
export function jamShareText(name: string, formattedTime: string | null | undefined): string {
  return formattedTime ? `${name} · ${formattedTime}` : name;
}
