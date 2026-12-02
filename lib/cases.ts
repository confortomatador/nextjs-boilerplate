/**
 * Structured portfolio database.
 *
 * The ten groupings below are the user-supplied case references. Handles are
 * preserved EXACTLY. Every narrative field is `null` until Echo Digital
 * validates it — null fields are never rendered. Do not fill them with
 * guesses: contract scope, dates, results and deliverables must come from the
 * agency.
 *
 * To add a case: append an entry, keep `id` unique, and set `status` to
 * "published" only after rights and facts are approved.
 */

import type { VerticalId } from "./verticals";

/** Participant classification. Use "neutral" until verified. */
export type ParticipantKind = "talent" | "brand" | "media" | "neutral";

export interface Participant {
  handle: string; // with leading @, exactly as supplied
  displayName: string | null; // [NEEDS INPUT] verified display name
  kind: ParticipantKind;
  profileVerified: boolean;
}

export interface CaseMedia {
  src: string;
  alt: string;
  width: number;
  height: number;
  rightsApproved: boolean;
}

export interface CaseStudy {
  id: string;
  number: string;
  participants: string[]; // participant handles
  title: string | null; // approved display title
  category: string | null;
  verticals: VerticalId[]; // approved associations only
  context: string | null;
  challenge: string | null;
  echoRole: string | null;
  strategy: string | null;
  execution: string | null;
  deliverables: string[] | null;
  verifiedResults: string[] | null;
  photos: CaseMedia[];
  video: CaseMedia | null;
  status: "pending-validation" | "published";
  featured: boolean;
}

const h = (handle: string): Participant => ({ handle, displayName: null, kind: "neutral", profileVerified: false });

/** Unique participant registry — repeated participants are shared nodes. */
export const PARTICIPANTS: Record<string, Participant> = Object.fromEntries(
  [
    "@ofcbarcelona",
    "@ediqueixinho",
    "@ftw.com.br",
    "@michael_calasans",
    "@gummy",
    "@pahtty_",
    "@recordoficial",
    "@eumariabrasileira",
    "@adudalacerda",
    "@suellensouz",
    "@oticasprevent",
    "@yuditamashiro",
    "@bancodf",
    "@redeglobo",
    "@lucianohuck",
    "@geracaodevalor",
    "@flavioaugustogv",
    "@larisalvadorofc",
    "@hugompmendes",
    "@gelaterialaverde",
  ].map((x) => [x, h(x)]),
);

const base = (number: string, participants: string[], featured = false): CaseStudy => ({
  id: `case-${number}`,
  number,
  participants,
  title: null,
  category: null,
  verticals: [],
  context: null,
  challenge: null,
  echoRole: null,
  strategy: null,
  execution: null,
  deliverables: null,
  verifiedResults: null,
  photos: [],
  video: null,
  status: "pending-validation",
  featured,
});

export const CASES: CaseStudy[] = [
  base("01", ["@ofcbarcelona", "@ediqueixinho"], true),
  base("02", ["@ftw.com.br", "@michael_calasans"], true),
  base("03", ["@gummy", "@pahtty_"], true),
  {
    ...base("04", ["@recordoficial", "@michael_calasans"]),
    // [ig] Text of the post on @echodigital.br. Echo's role in the case is still [NEEDS INPUT].
    context: "Michael Calasans está de volta à TV Record: destaque entre os participantes do novo reality show “Game dos 100”.",
  },
  base("05", ["@eumariabrasileira", "@adudalacerda"]),
  base("06", ["@suellensouz", "@oticasprevent"]),
  base("07", ["@yuditamashiro", "@bancodf"]),
  base("08", ["@ediqueixinho", "@redeglobo", "@lucianohuck"], true),
  base("09", ["@geracaodevalor", "@flavioaugustogv"]),
  base("10", ["@larisalvadorofc", "@hugompmendes", "@gelaterialaverde"]),
];

export const instagramUrl = (handle: string) => `https://www.instagram.com/${handle.replace(/^@/, "")}/`;

/** Cases a participant appears in — derived only from the supplied data. */
export function casesFor(handle: string) {
  return CASES.filter((c) => c.participants.includes(handle));
}

export function caseLabel(c: CaseStudy) {
  return c.title ?? c.participants.join(" × ");
}
