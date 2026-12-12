export const ISS_ELEMENTS_PATH = "/api/ops/iss-track?view=tle";
export const ISS_ELEMENTS_REFRESH_MS = 30 * 60_000;
const DAY_MS = 86_400_000;

export type IssElements = { line1: string; line2: string };

export function issElementsEpoch({ line1 }: IssElements): number {
  const match = /^(\d{2})(\d{3}\.\d{8})$/.exec(line1.slice(18, 32));
  if (!match) return NaN;
  const year = Number(match[1]);
  const start = Date.UTC(year >= 57 ? 1900 + year : 2000 + year, 0, 1);
  const day = Number(match[2]);
  return day >= 1 && day < 367 ? start + (day - 1) * DAY_MS : NaN;
}

export function parseIssElements(value: unknown, now = Date.now()): IssElements | null {
  if (!value || typeof value !== "object") return null;
  const { line1, line2 } = value as Partial<IssElements>;
  if (typeof line1 !== "string" || typeof line2 !== "string" ||
      !/^1 25544U .{60}$/.test(line1) || !/^2 25544 .{61}$/.test(line2)) return null;
  const data = { line1, line2 };
  const epoch = issElementsEpoch(data);
  if (!Number.isFinite(epoch) || now - epoch > 7 * DAY_MS || epoch - now > DAY_MS) return null;
  return data;
}

export function issElementsAreAging(elements: IssElements, now = Date.now()): boolean {
  return now - issElementsEpoch(elements) > 2 * DAY_MS;
}
