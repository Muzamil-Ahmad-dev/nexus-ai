export const createTestPdf = (pageTexts) => {
  const objects = [];

  const addObject = content => {
    objects.push(content);
    return objects.length;
  };

  addObject("<< /Type /Catalog /Pages 2 0 R >>");

  addObject("");

  const fontId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
  );

  const pageIds = [];

  for (const text of pageTexts) {
    const escaped = text
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

    const stream = text
      ? `BT /F1 12 Tf 50 750 Td (${escaped}) Tj ET`
      : "";

    const contentId = addObject(
      `<< /Length ${Buffer.byteLength(stream)} >>\n` +
      `stream\n${stream}\nendstream`
    );

    const pageId = addObject(
      "<< /Type /Page /Parent 2 0 R " +
      "/MediaBox [0 0 612 792] " +
      `/Resources << /Font << /F1 ${fontId} 0 R >> >> ` +
      `/Contents ${contentId} 0 R >>`
    );

    pageIds.push(pageId);
  }

  objects[1] =
    "<< /Type /Pages " +
    `/Count ${pageIds.length} ` +
    `/Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] >>`;

  let pdf = "%PDF-1.4\n";

  const offsets = [0];

  for (const [index, content] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf));

    pdf += `${index + 1} 0 obj\n`;
    pdf += `${content}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf);

  pdf += `xref\n0 ${offsets.length}\n`;
  pdf += "0000000000 65535 f \n";

  for (const offset of offsets.slice(1)) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }

  pdf += "trailer\n";
  pdf += `<< /Size ${offsets.length} /Root 1 0 R >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "ascii");
};
