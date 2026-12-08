import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import type { Page } from "@playwright/test";
import { expect, scenario, test } from "./fixtures";
import { openPage } from "./support/signIn";
import { admin } from "./support/supabase";

// The text react-pdf drew. It embeds its font, so each TJ string is glyph numbers, mapped back to
// letters through the ToUnicode table of the font the content stream last picked with Tf.
function readPdf(pdf: Buffer): { text: string; mediaBox: string } {
  const raw = pdf.toString("latin1");
  const objects = new Map<string, { dict: string; stream: string | null }>();
  for (const m of raw.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) {
    const body = m[2];
    const s = body.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
    let stream: string | null = null;
    if (s) {
      try {
        stream = inflateSync(Buffer.from(s[1], "latin1")).toString("latin1");
      } catch {
        stream = null;
      }
    }
    objects.set(m[1], { dict: s ? body.slice(0, s.index) : body, stream });
  }

  const unicode = new Map<string, Map<number, string>>();
  for (const fonts of raw.matchAll(/\/Font\s*<<([\s\S]*?)>>/g)) {
    for (const [, name, ref] of fonts[1].matchAll(/\/(\w+)\s+(\d+) 0 R/g)) {
      const toUnicode = objects.get(ref)?.dict.match(/\/ToUnicode (\d+) 0 R/)?.[1];
      const cmap = toUnicode ? objects.get(toUnicode)?.stream : null;
      if (!cmap) continue;
      const table = new Map<number, string>();
      for (const [, start, values] of cmap.matchAll(/<([0-9a-f]+)> <[0-9a-f]+> \[([^\]]*)\]/gi)) {
        [...values.matchAll(/<([0-9a-f]+)>/gi)].forEach((v, i) => table.set(parseInt(start, 16) + i, String.fromCodePoint(parseInt(v[1], 16))));
      }
      unicode.set(name, table);
    }
  }

  let text = "";
  for (const { stream } of objects.values()) {
    if (!stream || !/T[Jj]/.test(stream)) continue;
    let font = new Map<number, string>();
    for (const op of stream.matchAll(/\/(\w+) [\d.]+ Tf|\[([^\]]*)\]\s*TJ/g)) {
      if (op[1]) {
        font = unicode.get(op[1]) ?? new Map();
        continue;
      }
      for (const [, hex] of op[2].matchAll(/<([0-9a-fA-F]*)>/g)) {
        for (let i = 0; i < hex.length; i += 4) text += font.get(parseInt(hex.slice(i, i + 4), 16)) ?? "";
      }
      text += "\n";
    }
  }
  // In whole points: 612 × 792 is US Letter, 595 × 842 is A4.
  const mediaBox = (raw.match(/\/MediaBox \[([^\]]+)\]/)?.[1] ?? "").split(" ").map((n) => Math.round(Number(n))).join(" ");
  return { text, mediaBox };
}

// The file Download PDF saves, once it's done generating; the preview shows that same file.
// Generating and drawing a PDF can take several seconds on a busy machine, hence the longer waits.
async function downloadedPdf(page: Page) {
  const download = page.getByRole("link", { name: "Download PDF" });
  await expect(download).toBeVisible();
  const href = (await download.getAttribute("href"))!;
  await expect(page.getByRole("img", { name: /PDF preview$/ })).toHaveAttribute("data-rendered-url", href);
  const bytes = await page.evaluate(async (url) => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), href);
  return readPdf(Buffer.from(bytes));
}

const hymn = scenario.songs.find((s) => s.title === "Lantern of the Morning" && s.tune_id)!;
const ilahi = scenario.songs.find((s) => s.score_url)!;
const turkishNote = "Yavaş başla, ılık";

test("a set's PDF and CSV credit words and music, show Turkish letters, and keep notes for the set's owner", async ({ page, browser, freshMember }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chrome", "Computers only: the set page offers Create PDF and Export CSV from md up");
  const { data: set, error } = await admin
    .from("sets")
    .insert({ name: "Lantern night", owner_user_id: freshMember.id, link_sharing: "public" })
    .select("id")
    .single();
  if (error || !set) throw error;
  const { error: rowError } = await admin.from("set_songs").insert([
    { set_id: set.id, song_id: hymn.id, position: 0, key_note: "G", notes: "Capo 3, start soft", added_by_user_id: freshMember.id },
    { set_id: set.id, song_id: ilahi.id, position: 1, notes: turkishNote, added_by_user_id: freshMember.id },
  ]);
  if (rowError) throw rowError;

  try {
    await openPage(page, `/set/${set.id}/pdf`);
    await page.getByLabel("Songwriters").check();
    await page.getByLabel("Notes").check();
    let pdf = { text: "", mediaBox: "" };
    await expect(async () => {
      pdf = await downloadedPdf(page);
      expect(pdf.text).toContain(turkishNote);
    }).toPass({ timeout: 30_000 });
    expect(pdf.text).toContain("Capo 3, start soft");
    expect(pdf.text).toContain(ilahi.title);
    expect(pdf.text).toMatch(/Words: A\. Whitcombe · Music: (J\. Pell|M\. Ashdown)/);
    expect(pdf.mediaBox).toBe("0 0 612 792");

    // The choices are kept for next time, and A4 is a choice.
    await page.getByLabel("A4").check();
    await openPage(page, `/set/${set.id}/pdf`);
    await expect(page.getByLabel("Notes")).toBeChecked();
    await expect(page.getByLabel("A4")).toBeChecked();
    await expect(async () => expect((await downloadedPdf(page)).mediaBox).toBe("0 0 595 842")).toPass({ timeout: 30_000 });

    // The CSV offers the PDF's fields, with the same text.
    await openPage(page, `/set/${set.id}`);
    await page.getByRole("button", { name: "Export CSV" }).click();
    await page.getByRole("checkbox", { name: "Songwriters" }).check();
    await page.getByRole("checkbox", { name: "Notes" }).check();
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download", exact: true }).click();
    const csv = readFileSync((await (await downloading).path())!, "utf8");
    expect(csv.startsWith("﻿")).toBe(true);
    const [header, ...rows] = csv.slice(1).split("\n");
    // Songwriters is two columns there, with full names.
    expect(header).toBe('"#","Title","Subtitle","Key","Words","Music","Leader","Notes"');
    expect(rows[0]).toMatch(/^1,"Lantern of the Morning","Tune: Fernhollow","G","Ada Whitcombe","(Josiah Pell|Miriam Ashdown)","","Capo 3, start soft"$/);
    expect(rows[1]).toContain(`"${turkishNote}"`);

    const guest = await browser.newContext();
    const guestPage = await guest.newPage();
    await openPage(guestPage, `/set/${set.id}/pdf`);
    await expect(guestPage.getByLabel("Songwriters")).toBeVisible();
    await expect(guestPage.getByLabel("Notes")).toHaveCount(0);
    await expect(async () => {
      const { text } = await downloadedPdf(guestPage);
      expect(text).toContain("Lantern of the Morning");
      expect(text).not.toContain("Capo 3");
    }).toPass({ timeout: 30_000 });
    await guest.close();
  } finally {
    await admin.from("sets").delete().eq("id", set.id);
  }
});
