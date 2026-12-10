// builds and downloads csv files
type Cell = string | number | null | undefined;

// keeps one cell safe
function escapeCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  let text = String(value);

  // stop spreadsheet formula injection
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function downloadCsv(filename: string, rows: Cell[][]) {
  const csv = rows.map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
