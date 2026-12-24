/** Strip internal calc version tags from text shown to customers. */
export function scrubCustomerFacingDiagnosticText(text: string | null | undefined): string {
  if (!text) return '';
  return text.replace(/\s*\(calc [^)]+\)\.?/gi, '').trim();
}