import data from '../data/learn.json';

export interface Lesson {
  slug: string;
  section: string;
  title: string;
  summary: string;
  minutes: number;
  steps: [string, string][];
  keys: [string, string][];
  /** A YouTube id ("yt:XXXXXXXXXXX") or an mp4 URL. Set it to publish the lesson's video. */
  video: string | null;
  /** ISO 8601 duration for structured data, e.g. "PT2M30S". */
  duration: string | null;
}

export interface Section {
  id: string;
  title: string;
  description: string;
}

export const sections = data.sections as Section[];
export const lessons = data.lessons as Lesson[];
export const sectionById = Object.fromEntries(sections.map((s) => [s.id, s])) as Record<string, Section>;
export const lessonNumber = (slug: string) => lessons.findIndex((l) => l.slug === slug) + 1;
