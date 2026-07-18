export type SubtitleStatus = "normal" | "suspected" | "confirmed_sign" | "ignored";

export interface SubtitleItem {
  id: string; // Unique identifier (UUID or index)
  index: number; // Order index in the original file
  startTime: string; // HH:MM:SS.mmm
  endTime: string; // HH:MM:SS.mmm
  style: string; // ASS style, empty string for others
  actor: string; // ASS actor, empty string for others
  content: string; // Subtitle text (with tags)
  status: SubtitleStatus; // Status of validation
}

export interface ValidationRulesConfig {
  uppercaseOnly: boolean; // Additional rule #1: UPPERCASE contents
  containsTags: boolean; // Additional rule #2: contains curly braces {...}
}

export interface SubtitleFile {
  id: string;
  name: string;
  items: SubtitleItem[];
  encoding: "utf-8" | "windows-1251";
}
