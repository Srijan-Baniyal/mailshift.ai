import sanitizeHtml from "sanitize-html";

export function decodeBase64(str: string): string {
  try {
    const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "===".slice((base64.length + 3) % 4);
    return atob(padded);
  } catch {
    return str;
  }
}

export function extractEmailBody(message: any): { html: string; text: string } {
  const payload = message.payload;

  const findBody = (part: any): { text: string; html: string } => {
    let textBody = "";
    let htmlBody = "";

    if (part.body?.data) {
      const decoded = decodeBase64(part.body.data);
      if (part.mimeType === "text/plain") textBody = decoded;
      else if (part.mimeType === "text/html") htmlBody = decoded;
      else textBody = decoded;
    }

    if (part.parts) {
      for (const sub of part.parts) {
        const result = findBody(sub);
        if (result.text && !textBody) textBody = result.text;
        if (result.html && !htmlBody) htmlBody = result.html;
      }
    }
    return { text: textBody, html: htmlBody };
  };

  const { text, html } = findBody(payload);

  return {
    text: text || message.snippet || "No content available",
    html: html || "",
  };
}

export function sanitizeEmailHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2"]),
    allowedAttributes: {
      a: ["href", "name", "target"],
      img: ["src", "alt", "width", "height"],
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener" }),
    },
  });
}

export function extractHeaders(message: any) {
  const headers = message.payload?.headers || [];
  return {
    subject: headers.find((h: any) => h.name === "Subject")?.value || "No Subject",
    from: headers.find((h: any) => h.name === "From")?.value || "Unknown Sender",
    to: headers.find((h: any) => h.name === "To")?.value || "",
    date: headers.find((h: any) => h.name === "Date")?.value || "",
  };
}