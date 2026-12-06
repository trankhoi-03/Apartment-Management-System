export function getDownloadFilename(contentDisposition, fallbackName) {
  if (!contentDisposition) return fallbackName;

  // Ưu tiên filename* vì hỗ trợ tên file UTF-8 từ Content-Disposition.
  const utf8Match = contentDisposition.match(
    /filename\*\s*=\s*UTF-8''([^;]+)/i
  );

  if (utf8Match) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return fallbackName;
    }
  }

  // Fallback cho filename thông thường.
  const normalMatch = contentDisposition.match(
    /filename\s*=\s*"?([^";]+)"?/i
  );

  return normalMatch
    ? normalMatch[1].trim()
    : fallbackName;
}
