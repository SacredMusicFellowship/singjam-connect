import { describe, expect, it } from "vitest";
import { tidyArtistName } from "./artistName";

describe("tidyArtistName", () => {
  it("capitalises a name typed all in lower case", () => {
    expect(tidyArtistName("  mara   quill ")).toBe("Mara Quill");
    expect(tidyArtistName("sinéad o'brien")).toBe("Sinéad O'Brien");
    expect(tidyArtistName("jean-luc ponty")).toBe("Jean-Luc Ponty");
  });

  it("capitalises a name of several words typed in capitals", () => {
    expect(tidyArtistName("MARA QUILL")).toBe("Mara Quill");
  });

  it("keeps a one-word name in capitals and any mixed-case name as typed", () => {
    expect(tidyArtistName("ABBA")).toBe("ABBA");
    expect(tidyArtistName("k.d. Lang")).toBe("k.d. Lang");
    expect(tidyArtistName("The McCrary Sisters")).toBe("The McCrary Sisters");
    expect(tidyArtistName("2 4 6")).toBe("2 4 6");
  });
});
