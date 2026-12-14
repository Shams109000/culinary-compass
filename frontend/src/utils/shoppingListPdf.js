import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Formats an ingredient name with title casing without mutating the source string.
 */
const formatIngredientName = (name = '') =>
  String(name)
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

/**
 * Generates and downloads a formatted, printable PDF for the logged-in user's shopping list.
 * Does not mutate or delete any shopping list items.
 */
export const exportShoppingListToPdf = (items, userName = '') => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('EMPTY_LIST');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const now = new Date();

  const formattedDate = now.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const dateSlug = now.toISOString().slice(0, 10);

  // Header Banner (Deep Navy)
  doc.setFillColor(11, 19, 43); // #0B132B
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Fresh Green Accent Strip
  doc.setFillColor(16, 185, 129); // #10B981
  doc.rect(0, 34, pageWidth, 2, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Culinary Compass \u2013 Shopping List', marginX, 16);

  // Subtitle & Generation Metadata
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(`Generated on: ${formattedDate}`, marginX, 24);

  if (userName) {
    doc.text(`Prepared for: ${userName}`, pageWidth - marginX, 24, { align: 'right' });
  }

  // Summary Stats Bar
  const pendingCount = items.filter((item) => !item.completed).length;
  const completedCount = items.length - pendingCount;

  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(marginX, 42, pageWidth - marginX * 2, 12, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Items: ${items.length}`, marginX + 5, 49.5);

  doc.setTextColor(5, 150, 105); // culinary-600
  doc.text(`To Buy: ${pendingCount}`, marginX + 52, 49.5);

  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Purchased: ${completedCount}`, marginX + 95, 49.5);

  // Preserve clean order: pending items first, then completed items
  const orderedItems = [
    ...items.filter((i) => !i.completed),
    ...items.filter((i) => i.completed),
  ];

  const tableRows = orderedItems.map((item, idx) => {
    const addedDate = item.createdAt
      ? new Date(item.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '—';

    return [
      '', // Vector checkbox drawn in didDrawCell
      String(idx + 1),
      formatIngredientName(item.ingredient),
      item.quantity !== undefined && item.quantity !== null ? String(item.quantity) : '1',
      item.unit || 'pieces',
      item.completed ? 'Purchased' : 'To Buy',
      addedDate,
    ];
  });

  autoTable(doc, {
    startY: 60,
    margin: { left: marginX, right: marginX, bottom: 20 },
    head: [['Done', '#', 'Ingredient / Item', 'Quantity', 'Unit', 'Status', 'Added On']],
    body: tableRows,
    showHead: 'everyPage',
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: { top: 3.5, right: 3, bottom: 3.5, left: 3 },
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [5, 150, 105], // culinary-600
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 11, halign: 'center' },
      2: { cellWidth: 'auto', fontStyle: 'bold' },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 22 },
      5: { cellWidth: 24, halign: 'center' },
      6: { cellWidth: 27 },
    },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const rowItem = orderedItems[data.row.index];
        if (rowItem?.completed) {
          data.cell.styles.textColor = [148, 163, 184]; // muted slate-400
        }
      }
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 0) {
        const rowItem = orderedItems[data.row.index];
        const boxSize = 4.2;
        const boxX = data.cell.x + (data.cell.width - boxSize) / 2;
        const boxY = data.cell.y + (data.cell.height - boxSize) / 2;

        doc.setDrawColor(100, 116, 139);
        doc.setLineWidth(0.35);
        doc.rect(boxX, boxY, boxSize, boxSize);

        // Draw subtle checkmark if item is already marked completed in the app
        if (rowItem?.completed) {
          doc.setDrawColor(5, 150, 105);
          doc.setLineWidth(0.55);
          doc.line(boxX + 0.9, boxY + 2.2, boxX + 1.8, boxY + 3.2);
          doc.line(boxX + 1.8, boxY + 3.2, boxX + 3.4, boxY + 1.1);
        }
      }
    },
  });

  // Add page numbers & footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Culinary Compass \u2022 Smart Pantry & Recipe Discovery System',
      marginX,
      pageHeight - 8.5
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, {
      align: 'right',
    });
  }

  doc.save(`culinary-compass-shopping-list-${dateSlug}.pdf`);
};
