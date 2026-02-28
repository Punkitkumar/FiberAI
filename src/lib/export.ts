import { SearchResult } from '@/lib/search/searchEngine';

export function exportToCSV(data: SearchResult[], filename: string = 'results.csv') {
  const headers = ['Domain', 'Company Name', 'Category', 'Country', 'State', 'City', 'Tech Count', 'Technologies'];
  
  const rows = data.map((item) => [
    item.domain,
    item.name || '',
    item.category || '',
    item.country || '',
    item.state || '',
    item.city || '',
    item.techCount || 0,
    (item.technologies || []).map((t) => t.name).join('; '),
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((cell) => {
          // Escape quotes and wrap in quotes if contains comma or quotes
          if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"'))) {
            return `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportToJSON(data: SearchResult[], filename: string = 'results.json') {
  const jsonContent = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
