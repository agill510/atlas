/** One trip to a country. A country visited three times has three visits. */
export type Visit = {
  id: string;
  /** ISO 3166-1 alpha-2, e.g. "FR". */
  cc: string;
  /**
   * When, as precisely as the person remembers:
   * YYYY-MM (month and year), YYYY (year only), --MM (month only), or null (no idea).
   */
  date: string | null;
  /** Cities or places, free text ("Paris, Nice"). */
  cities?: string;
  note?: string;
  at: number;
};

export type State = {
  onboarded: boolean;
  name: string;
  /** Profile photo as a small JPEG data URI. */
  photo?: string | null;
  /** Birth month as YYYY-MM (or YYYY), for "how old you were" on each trip. */
  born?: string | null;
  /** Home country (ISO alpha-2). Not counted as a visit unless the person logs one. */
  home: string | null;
  visits: Visit[];
  /** Want to go, newest first (ISO alpha-2). */
  want: string[];
  /** Distance units for Data. */
  units?: 'mi' | 'km';
  /** Dark blue (default) or white look. 'light' and 'dark' are from before the recolour and open as dark blue. */
  theme?: 'navy' | 'white' | 'light' | 'dark';
};
