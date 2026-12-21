/**
 * Splits CSV text into rows of fields. Separators, line breaks and escaped quotes ("") are allowed
 * inside quoted fields. Brazilian banks often separate the columns with semicolons.
 */
export function parseCSV(content: string): string[][] {
  const text = content.replace(/^\uFEFF/, "");
  const header = text.split("\n", 1)[0];
  const separator = header.split(";").length > header.split(",").length ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const endField = () => {
    row.push(field.trim());
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === separator && !inQuotes) {
      endField();
    } else if (char === "\n" && !inQuotes) {
      endRow();
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) endRow();

  return rows;
}
