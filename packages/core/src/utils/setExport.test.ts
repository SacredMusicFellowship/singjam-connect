import { describe, expect, it } from 'vitest';
import { SET_EXPORT_FIELDS, setSongExportText } from './setExport';

describe('setSongExportText', () => {
  it("credits a hymn's words and music apart, as the set page does", () => {
    const text = setSongExportText({
      title: 'Love Divine, All Loves Excelling',
      card: {
        composers: ['Charles Wesley', 'Rowland H. Prichard'],
        cultures: [],
        recording_artists: [],
        card_identity: { tune: 'Hyfrydol', tune_slug: 'hyfrydol', words: ['Charles Wesley'], music: ['Rowland H. Prichard'], line: 'tune' },
      },
    });
    expect(text.songwriters).toBe('Words: C. Wesley · Music: R. H. Prichard');
    expect(text.subtitle).toBe('Tune: Hyfrydol');
  });

  it('names lyricists as well as composers for a song without a card yet', () => {
    const text = setSongExportText({
      title: 'Paper Boats',
      display_artist: 'The Lanterns',
      byline: 'The Lanterns',
      song_composers: [{ people: { name: 'June Hale' } }, { people: { name: 'Ada Whitcombe' } }],
      song_lyricists: [{ people: { name: 'Ada Whitcombe' } }],
    });
    expect(text).toEqual({ subtitle: 'The Lanterns', songwriters: 'June Hale, Ada Whitcombe' });
  });
});

describe('SET_EXPORT_FIELDS', () => {
  it('keeps leaders and notes for collaborators', () => {
    expect(SET_EXPORT_FIELDS.filter((f) => f.collaboratorsOnly).map((f) => f.key)).toEqual(['leader', 'notes']);
  });
});
