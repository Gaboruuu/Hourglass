/**
 * Changelog data for the Hourglass app.
 *
 * Each entry represents a release version with its changes.
 * The first entry in the array is always the latest/current version.
 *
 * When adding a new release, insert it at the TOP of the CHANGELOG array.
 */

export type ChangeCategory = "feature" | "fix" | "improvement" | "breaking";
export type ReleaseType = "major" | "minor" | "patch";

export interface ChangeEntry {
  category: ChangeCategory;
  description: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  summary: string; // Brief one-liner for the update popup
  type: ReleaseType;
  changes: ChangeEntry[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.1.1",
    date: "2026-12-26",
    title: "Right on Time",
    summary:
      "Reset dates and reminders are now correct for your region, and the app is much smaller and faster.",
    type: "patch",
    changes: [
      {
        category: "fix",
        description:
          "Recurring events such as Spiral Abyss, Imaginarium Theater and Shiyu Defense show the correct reset date",
      },
      {
        category: "fix",
        description:
          "Reminders arrive at the right time for your region, never after an event has ended",
      },
      {
        category: "fix",
        description:
          "The app remembers the region you chose",
      },
      {
        category: "fix",
        description:
          "Events no longer end one day early on phones in the Americas",
      },
      {
        category: "fix",
        description:
          "The Home screen shows events until they really end",
      },
      {
        category: "fix",
        description:
          "Events that end and recurring events that reset are updated while the app is open",
      },
      {
        category: "improvement",
        description:
          "Events load faster and use much less data",
      },
      {
        category: "improvement",
        description:
          "The app is much smaller to download and install",
      },
      {
        category: "fix",
        description:
          "When the server has a problem, the app keeps the events it already loaded and tries again the next time you open it",
      },
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-06",
    title: "Better Events & Stability",
    summary:
      "More accurate events for every game, clearer messages when something goes wrong, and lots of fixes behind the scenes.",
    type: "minor",
    changes: [
      {
        category: "improvement",
        description:
          "Events are now collected from a new, more reliable source, with more accurate start and end dates",
      },
      {
        category: "improvement",
        description:
          "Clearer messages when the server is slow to respond or can't be reached",
      },
      {
        category: "fix",
        description:
          "Game icons now show correctly in notification history and notification settings",
      },
      {
        category: "improvement",
        description: "Security and stability improvements",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "2026-08-22",
    title: "Official Alpha Release",
    summary:
      "Hourglass is officially in Alpha! Featuring a brand new changelog system so you never miss an update.",
    type: "major",
    changes: [
      {
        category: "feature",
        description: "In-app changelog — see what's new from Settings",
      },
      {
        category: "feature",
        description:
          "Update popup — brief summary shown once after each update",
      },
      {
        category: "improvement",
        description:
          "Version and build date are now dynamic instead of hardcoded",
      },
      {
        category: "improvement",
        description: "Transitioned from Dev phase to official Alpha 1.0.0",
      },
    ],
  },
];

/**
 * Helper to get the current (latest) version info.
 */
export function getCurrentVersion(): ChangelogEntry {
  return CHANGELOG[0];
}

/**
 * Helper to get a formatted version label.
 */
export function getVersionLabel(): string {
  const current = getCurrentVersion();
  return `Alpha ${current.version}`;
}
