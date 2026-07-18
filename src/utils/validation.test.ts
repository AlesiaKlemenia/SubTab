import {
  hasSignKeyword,
  isUppercase,
  hasCurlyTags,
  calculateStatus,
  stripCurlyTags,
} from "./validation";
import { SubtitleItem } from "../types";

describe("Validation Utility Functions", () => {
  test("hasSignKeyword detects sign keywords case-insensitively", () => {
    expect(hasSignKeyword("Signs")).toBe(true);
    expect(hasSignKeyword("надпись_1")).toBe(true);
    expect(hasSignKeyword("TEXT")).toBe(true);
    expect(hasSignKeyword("Dialogue")).toBe(false);
  });

  test("isUppercase checks for uppercase letters only", () => {
    expect(isUppercase("HELLO WORLD")).toBe(true);
    expect(isUppercase("ПРИВЕТ")).toBe(true);
    expect(isUppercase("Hello")).toBe(false);
    expect(isUppercase("12345")).toBe(false); // No letters
    expect(isUppercase("!!!")).toBe(false); // No letters
  });

  test("hasCurlyTags detects curly brace tags", () => {
    expect(hasCurlyTags("{\\an8}Hello")).toBe(true);
    expect(hasCurlyTags("Hello {tag} world")).toBe(true);
    expect(hasCurlyTags("Hello world")).toBe(false);
  });

  test("stripCurlyTags removes curly brace tags", () => {
    expect(stripCurlyTags("{\\an8}Hello")).toBe("Hello");
    expect(stripCurlyTags("{\\an8}Hello {\\b1}World")).toBe("Hello World");
    expect(stripCurlyTags("No tags here")).toBe("No tags here");
  });
});

describe("Status Calculation Engine", () => {
  const defaultConfig = {
    uppercaseOnly: true,
    containsTags: true,
  };

  test("should classify as confirmed_sign if Style or Actor contains sign keywords", () => {
    const item: Omit<SubtitleItem, "status"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default_Sign",
      actor: "Narrator",
      content: "Hello",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("confirmed_sign");

    const item2: Omit<SubtitleItem, "status"> = {
      id: "2",
      index: 2,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "текст",
      content: "Hello",
    };
    expect(calculateStatus(item2, defaultConfig)).toBe("confirmed_sign");
  });

  test("should classify as suspected if uppercase is detected and rule is enabled", () => {
    const item: Omit<SubtitleItem, "status"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      content: "HELLO WORLD",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("suspected");
    
    // If disabled, should be normal
    expect(calculateStatus(item, { ...defaultConfig, uppercaseOnly: false })).toBe("normal");
  });

  test("should classify as suspected if tags are detected and rule is enabled", () => {
    const item: Omit<SubtitleItem, "status"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      content: "{\\an8}Hello",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("suspected");

    // If disabled, should be normal
    expect(calculateStatus(item, { ...defaultConfig, containsTags: false })).toBe("normal");
  });

  test("should classify as normal if no rules are violated", () => {
    const item: Omit<SubtitleItem, "status"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      content: "Hello World",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("normal");
  });
});
