import { SubtitleItem } from "../types";

/**
 * Normalizes any parsed timecode to HH:MM:SS.mmm format
 */
export function normalizeTime(timeStr: string): string {
  try {
    const cleanTime = timeStr.trim().replace(",", ".");
    const parts = cleanTime.split(":");
    
    // Check if parts exist and have digits
    if (parts.length === 0 || parts.some(p => !/\d/.test(p))) {
      return "00:00:00.000";
    }
    
    let hours = "00";
    let minutes = "00";
    let secondsWithMs = "00.000";

    if (parts.length === 3) {
      hours = parts[0];
      minutes = parts[1];
      secondsWithMs = parts[2];
    } else if (parts.length === 2) {
      minutes = parts[0];
      secondsWithMs = parts[1];
    } else {
      secondsWithMs = parts[0];
    }

    // Pad hours and minutes
    hours = hours.padStart(2, "0");
    minutes = minutes.padStart(2, "0");

    // Split seconds and milliseconds
    const secParts = secondsWithMs.split(".");
    const seconds = secParts[0].padStart(2, "0");
    let ms = "000";
    
    if (secParts.length > 1) {
      ms = secParts[1];
      if (ms.length === 2) {
        // e.g. .15 in ASS centiseconds is 150ms
        ms = ms + "0";
      } else if (ms.length === 1) {
        ms = ms + "00";
      } else if (ms.length > 3) {
        ms = ms.slice(0, 3);
      } else {
        ms = ms.padEnd(3, "0");
      }
    }

    return `${hours}:${minutes}:${seconds}.${ms}`;
  } catch (error) {
    console.error("Error normalizing timecode:", timeStr, error);
    return "00:00:00.000";
  }
}

/**
 * Generates a unique ID (simple browser-compatible UUID fallback)
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * Parses an SRT file content
 */
export function parseSRT(content: string): SubtitleItem[] {
  const items: SubtitleItem[] = [];
  try {
    const blocks = content.split(/\r?\n\r?\n/);
    let indexCounter = 1;

    for (const block of blocks) {
      const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) continue;

      // First line might be the index
      let lineIndex = 0;
      let rawIndex = indexCounter;
      if (/^\d+$/.test(lines[0])) {
        rawIndex = parseInt(lines[0], 10);
        lineIndex = 1;
      }

      // Check if this line has the timing format
      const timingLine = lines[lineIndex];
      if (!timingLine || !timingLine.includes("-->")) {
        continue;
      }

      const timeParts = timingLine.split("-->").map(p => p.trim());
      if (timeParts.length < 2) continue;

      const startTime = normalizeTime(timeParts[0]);
      const endTime = normalizeTime(timeParts[1]);

      // Subtitle text is the remaining lines
      const subtitleText = lines.slice(lineIndex + 1).join("\n");

      items.push({
        id: generateId(),
        index: rawIndex,
        startTime,
        endTime,
        style: "",
        actor: "",
        content: subtitleText,
        status: "normal",
      });

      indexCounter++;
    }
  } catch (error) {
    console.error("Critical error parsing SRT file:", error);
    throw error;
  }
  return items;
}

/**
 * Parses a WebVTT (.vtt) file content
 */
export function parseVTT(content: string): SubtitleItem[] {
  const items: SubtitleItem[] = [];
  try {
    const lines = content.split(/\r?\n/);
    if (lines.length === 0) return items;

    // Check header
    if (!lines[0].trim().startsWith("WEBVTT")) {
      console.warn("VTT file does not start with WEBVTT signature");
    }

    let i = 1;
    let indexCounter = 1;

    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) {
        i++;
        continue;
      }

      // If it's a metadata block (like NOTE or Style block), skip it
      if (line.startsWith("NOTE") || line.startsWith("STYLE") || line.startsWith("REGION")) {
        while (i < lines.length && lines[i].trim() !== "") {
          i++;
        }
        i++;
        continue;
      }

      // If it's a timing line or an identifier followed by a timing line
      let timingLine = "";
      let rawIndex = indexCounter;

      if (line.includes("-->")) {
        timingLine = line;
      } else if (i + 1 < lines.length && lines[i + 1].trim().includes("-->")) {
        // The current line is an identifier
        timingLine = lines[i + 1].trim();
        const possibleIndex = parseInt(line, 10);
        if (!isNaN(possibleIndex)) {
          rawIndex = possibleIndex;
        }
        i++; // skip identifier
      }

      if (timingLine) {
        const timeParts = timingLine.split("-->").map(p => p.trim());
        if (timeParts.length >= 2) {
          // Normalize VTT timings which may include settings e.g. "00:00.000 --> 00:02.000 align:middle"
          const startPart = timeParts[0];
          const endPart = timeParts[1].split(/\s+/)[0]; // strip VTT layout settings

          const startTime = normalizeTime(startPart);
          const endTime = normalizeTime(endPart);

          // Read subtitle text lines until empty line
          i++;
          const textLines: string[] = [];
          while (i < lines.length && lines[i].trim() !== "") {
            textLines.push(lines[i].trim());
            i++;
          }

          items.push({
            id: generateId(),
            index: rawIndex,
            startTime,
            endTime,
            style: "",
            actor: "",
            content: textLines.join("\n"),
            status: "normal",
          });

          indexCounter++;
        }
      }
      i++;
    }
  } catch (error) {
    console.error("Critical error parsing VTT file:", error);
    throw error;
  }
  return items;
}

/**
 * Parses an ASS (.ass) file content
 */
export function parseASS(content: string): SubtitleItem[] {
  const items: SubtitleItem[] = [];
  try {
    const lines = content.split(/\r?\n/);
    let inEventsSection = false;
    let formatColumns: string[] = [];
    let indexCounter = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Check section header
      if (line.startsWith("[") && line.endsWith("]")) {
        const sectionName = line.slice(1, -1).toLowerCase();
        inEventsSection = sectionName === "events";
        continue;
      }

      if (!inEventsSection) continue;

      // Parse Format line
      if (line.startsWith("Format:")) {
        const formatString = line.slice("Format:".length).trim();
        formatColumns = formatString.split(",").map(c => c.trim().toLowerCase());
        continue;
      }

      // Parse Dialogue lines
      if (line.startsWith("Dialogue:")) {
        const dialogueData = line.slice("Dialogue:".length).trim();
        
        // Split dialogue fields. The last field (Text) can contain commas.
        // Therefore, we split by commas up to the count of format columns - 1.
        const numFields = formatColumns.length > 0 ? formatColumns.length : 10;
        const fields: string[] = [];
        let remaining = dialogueData;

        for (let f = 0; f < numFields - 1; f++) {
          const commaIndex = remaining.indexOf(",");
          if (commaIndex === -1) {
            fields.push(remaining);
            remaining = "";
            break;
          }
          fields.push(remaining.substring(0, commaIndex));
          remaining = remaining.substring(commaIndex + 1);
        }
        fields.push(remaining); // Append final remaining text as the last field

        // Pad fields if there are fewer fields than format columns
        while (fields.length < numFields) {
          fields.push("");
        }

        // Map fields to standard headers
        let startTimeIdx = 1;
        let endTimeIdx = 2;
        let styleIdx = 3;
        let actorIdx = 4;
        let textIdx = 9;

        if (formatColumns.length > 0) {
          startTimeIdx = formatColumns.indexOf("start");
          endTimeIdx = formatColumns.indexOf("end");
          styleIdx = formatColumns.indexOf("style");
          actorIdx = formatColumns.indexOf("name"); // "Name" column represents Actor in ASS
          textIdx = formatColumns.indexOf("text");
        }

        const rawStart = fields[startTimeIdx] || "0:00:00.00";
        const rawEnd = fields[endTimeIdx] || "0:00:00.00";
        const style = fields[styleIdx] || "";
        const actor = fields[actorIdx] || "";
        const rawContent = fields[textIdx] || "";

        items.push({
          id: generateId(),
          index: indexCounter,
          startTime: normalizeTime(rawStart),
          endTime: normalizeTime(rawEnd),
          style,
          actor,
          content: rawContent,
          status: "normal",
        });

        indexCounter++;
      }
    }
  } catch (error) {
    console.error("Critical error parsing ASS file:", error);
    throw error;
  }
  return items;
}
