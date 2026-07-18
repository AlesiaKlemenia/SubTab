import { SubtitleItem, ValidationRulesConfig, SubtitleStatus } from "../types";

// Keywords for the built-in "signs" check
const SIGN_KEYWORDS = ["sign", "signs", "text", "надпись", "надписи", "текст"];

/**
 * Checks if a string contains any of the sign keywords (case-insensitive)
 */
export function hasSignKeyword(str: string): boolean {
  if (!str) return false;
  const normalized = str.toLowerCase();
  return SIGN_KEYWORDS.some(keyword => normalized.includes(keyword));
}

/**
 * Checks if the content is entirely in UPPERCASE (and has at least one letter)
 */
export function isUppercase(str: string): boolean {
  if (!str) return false;
  // Check if it contains at least one English or Russian letter
  const hasLetters = /[a-zA-Zа-яА-ЯёЁ]/.test(str);
  if (!hasLetters) return false;
  
  // Check if it has no lowercase letters
  const hasLowercase = /[a-zа-яё]/.test(str);
  return !hasLowercase;
}

/**
 * Checks if the content contains curly braces tags e.g. {...}
 */
export function hasCurlyTags(str: string): boolean {
  if (!str) return false;
  return /\{.*?\}/.test(str);
}

/**
 * Validates a subtitle item and returns its rule-based status.
 * This does NOT account for user overrides (like 'ignored' state) which are handled at the state layer.
 */
export function calculateStatus(
  item: Omit<SubtitleItem, "status">,
  config: ValidationRulesConfig
): SubtitleStatus {
  try {
    // 1. Built-in rule (Red / confirmed_sign)
    if (hasSignKeyword(item.style) || hasSignKeyword(item.actor)) {
      return "confirmed_sign";
    }

    // 2. Additional rules (Amber / suspected)
    if (config.uppercaseOnly && isUppercase(item.content)) {
      return "suspected";
    }

    if (config.containsTags && hasCurlyTags(item.content)) {
      return "suspected";
    }

    return "normal";
  } catch (error) {
    console.error("Error calculating validation status:", error);
    return "normal";
  }
}

/**
 * Strips curly brace tags and what is inside them from the subtitle content.
 * e.g., "{\an8}Hello" -> "Hello"
 */
export function stripCurlyTags(content: string): string {
  try {
    return content.replace(/\{.*?\}/g, "").trim();
  } catch (error) {
    console.error("Error stripping tags:", error);
    return content;
  }
}
