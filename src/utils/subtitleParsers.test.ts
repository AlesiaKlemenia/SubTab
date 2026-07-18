import { parseSRT, parseVTT, parseASS, normalizeTime } from "./subtitleParsers";

describe("Subtitle Time Normalization", () => {
  test("should normalize SRT time format (comma separator)", () => {
    expect(normalizeTime("00:01:23,123")).toBe("00:01:23.123");
  });

  test("should normalize ASS time format (centiseconds)", () => {
    expect(normalizeTime("0:04:12.15")).toBe("00:04:12.150");
    expect(normalizeTime("00:04:12.5")).toBe("00:04:12.500");
  });

  test("should normalize short VTT format (no hours)", () => {
    expect(normalizeTime("04:12.150")).toBe("00:04:12.150");
  });

  test("should handle invalid timecodes gracefully", () => {
    expect(normalizeTime("invalid")).toBe("00:00:00.000");
  });
});

describe("SRT Parser", () => {
  test("should parse standard SRT subtitles successfully", () => {
    const srtData = `1
00:00:02,040 --> 00:00:04,120
Welcome to the grid of the future.

2
00:00:05,000 --> 00:00:07,220
SIGNAL LOST. RECONNECTING.
`;
    const result = parseSRT(srtData);
    expect(result).toHaveLength(2);
    expect(result[0].index).toBe(1);
    expect(result[0].startTime).toBe("00:00:02.040");
    expect(result[0].endTime).toBe("00:00:04.120");
    expect(result[0].content).toBe("Welcome to the grid of the future.");
    expect(result[0].style).toBe("");
    expect(result[0].actor).toBe("");

    expect(result[1].index).toBe(2);
    expect(result[1].startTime).toBe("00:00:05.000");
    expect(result[1].endTime).toBe("00:00:07.220");
    expect(result[1].content).toBe("SIGNAL LOST. RECONNECTING.");
  });
});

describe("WebVTT Parser", () => {
  test("should parse WebVTT format including notes", () => {
    const vttData = `WEBVTT

NOTE
This is a comment block in WebVTT

1
00:00:02.040 --> 00:00:04.120 align:middle
Welcome to the VTT format.

2
00:00:05.000 --> 00:00:07.220
Another subtitle line.
`;
    const result = parseVTT(vttData);
    expect(result).toHaveLength(2);
    expect(result[0].index).toBe(1);
    expect(result[0].startTime).toBe("00:00:02.040");
    expect(result[0].endTime).toBe("00:00:04.120");
    expect(result[0].content).toBe("Welcome to the VTT format.");

    expect(result[1].index).toBe(2);
    expect(result[1].startTime).toBe("00:00:05.000");
    expect(result[1].endTime).toBe("00:00:07.220");
    expect(result[1].content).toBe("Another subtitle line.");
  });
});

describe("ASS Parser", () => {
  test("should parse ASS subtitle file and extract dialogue events", () => {
    const assData = `[Script Info]
Title: Test ASS

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,2,2,10,10,10,1
Style: Signs,Arial,24,&H0000FFFF,&H000000FF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,2,2,2,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:01:20.15,0:01:23.50,Default,Narrator,0000,0000,0000,,Hello, world!
Dialogue: 0,0:01:25.00,0:01:28.10,Signs,Signboard,0000,0000,0000,,{\\an8}WARNING: HIGH VOLTAGE
`;
    const result = parseASS(assData);
    expect(result).toHaveLength(2);
    expect(result[0].index).toBe(1);
    expect(result[0].startTime).toBe("00:01:20.150");
    expect(result[0].endTime).toBe("00:01:23.500");
    expect(result[0].style).toBe("Default");
    expect(result[0].actor).toBe("Narrator");
    expect(result[0].content).toBe("Hello, world!");

    expect(result[1].index).toBe(2);
    expect(result[1].startTime).toBe("00:01:25.000");
    expect(result[1].endTime).toBe("00:01:28.100");
    expect(result[1].style).toBe("Signs");
    expect(result[1].actor).toBe("Signboard");
    expect(result[1].content).toBe("{\\an8}WARNING: HIGH VOLTAGE");
  });
});
