import type { Needs } from "src/types/internal/Needs";

const needs: Needs = { backgroundLocation: "location" };

/** What has to be granted before the platform takes a question about something else. */
export const NEEDS = new Map<string, string>(Object.entries(needs));
