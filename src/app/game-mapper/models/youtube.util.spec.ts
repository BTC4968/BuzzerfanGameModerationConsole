import {
  extractYouTubeId,
  extractYouTubeStartSeconds,
  toYouTubeEmbed,
} from './youtube.util';

const ID = 'aUL3haqhg_8';

describe('extractYouTubeId', () => {
  it('reads the id from a watch URL', () => {
    expect(extractYouTubeId(`https://www.youtube.com/watch?v=${ID}`)).toBe(ID);
  });

  it('reads the id from a watch URL with extra params', () => {
    expect(extractYouTubeId(`https://www.youtube.com/watch?v=${ID}&t=90s&list=abc`)).toBe(ID);
  });

  it('reads the id from a youtu.be short link', () => {
    expect(extractYouTubeId(`https://youtu.be/${ID}`)).toBe(ID);
  });

  it('reads the id from embed, shorts and live paths', () => {
    expect(extractYouTubeId(`https://www.youtube.com/embed/${ID}`)).toBe(ID);
    expect(extractYouTubeId(`https://www.youtube.com/shorts/${ID}`)).toBe(ID);
    expect(extractYouTubeId(`https://www.youtube.com/live/${ID}`)).toBe(ID);
  });

  it('accepts a bare 11-char id and trims whitespace', () => {
    expect(extractYouTubeId(ID)).toBe(ID);
    expect(extractYouTubeId(`  ${ID}  `)).toBe(ID);
  });

  it('returns null for non-YouTube hosts, junk, and empty input', () => {
    expect(extractYouTubeId('https://vimeo.com/123456')).toBeNull();
    expect(extractYouTubeId('https://www.youtube.com/watch?v=tooshort')).toBeNull();
    expect(extractYouTubeId('not a url')).toBeNull();
    expect(extractYouTubeId('')).toBeNull();
    expect(extractYouTubeId(null)).toBeNull();
    expect(extractYouTubeId(undefined)).toBeNull();
  });
});

describe('extractYouTubeStartSeconds', () => {
  it('reads start time from common YouTube URL forms', () => {
    expect(extractYouTubeStartSeconds(`https://www.youtube.com/watch?v=${ID}&t=90s`)).toBe(90);
    expect(extractYouTubeStartSeconds(`https://youtu.be/${ID}?start=120`)).toBe(120);
    expect(extractYouTubeStartSeconds(`https://www.youtube.com/embed/${ID}#t=1m30s`)).toBe(90);
  });

  it('returns null when no usable start time is present', () => {
    expect(extractYouTubeStartSeconds(`https://www.youtube.com/watch?v=${ID}`)).toBeNull();
    expect(extractYouTubeStartSeconds('not a url')).toBeNull();
    expect(extractYouTubeStartSeconds('')).toBeNull();
    expect(extractYouTubeStartSeconds(null)).toBeNull();
  });
});

describe('toYouTubeEmbed', () => {
  it('produces the nocookie embed URL for any supported shape', () => {
    const expected = `https://www.youtube-nocookie.com/embed/${ID}`;
    expect(toYouTubeEmbed(`https://www.youtube.com/watch?v=${ID}`)).toBe(expected);
    expect(toYouTubeEmbed(`https://youtu.be/${ID}`)).toBe(expected);
    expect(toYouTubeEmbed(`https://www.youtube.com/embed/${ID}`)).toBe(expected);
  });

  it('appends a floored start time when given a positive startSec', () => {
    expect(toYouTubeEmbed(`https://youtu.be/${ID}`, { startSec: 92.7 })).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?start=92`,
    );
  });

  it('ignores a zero, negative, or non-finite startSec', () => {
    const base = `https://www.youtube-nocookie.com/embed/${ID}`;
    expect(toYouTubeEmbed(`https://youtu.be/${ID}`, { startSec: 0 })).toBe(base);
    expect(toYouTubeEmbed(`https://youtu.be/${ID}`, { startSec: -5 })).toBe(base);
    expect(toYouTubeEmbed(`https://youtu.be/${ID}`, { startSec: NaN })).toBe(base);
  });

  it('returns null when the input is not a usable YouTube URL', () => {
    expect(toYouTubeEmbed('https://vimeo.com/123456')).toBeNull();
    expect(toYouTubeEmbed('')).toBeNull();
    expect(toYouTubeEmbed(null)).toBeNull();
  });
});
