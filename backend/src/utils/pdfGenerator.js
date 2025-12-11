import PDFDocument from 'pdfkit';

export const generateCSV = (data, columns) => {
    if (!data || data.length === 0) {
        return columns.join(',') + '\n';
    }

    const headers = columns.join(',');
    const rows = data.map(item => {
        return columns.map(col => {
            const value = item[col];
            // Escape commas and quotes in CSV
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                return `"${value.replace(/"/g, '""')}"`;
            }
            return value || '';
        }).join(',');
    });

    return headers + '\n' + rows.join('\n');
};

export const generatePDF = (data, title, stream) => {
    const doc = new PDFDocument({ margin: 50 });

    doc.pipe(stream);

    // Title
    doc.fontSize(20).text(title, { align: 'center' });
    doc.moveDown();

    if (!data || data.length === 0) {
        doc.fontSize(12).text('No data available');
        doc.end();
        return;
    }

    // Table headers
    const headers = Object.keys(data[0]);
    const columnWidth = 500 / headers.length;
    let y = doc.y;

    doc.fontSize(10).font('Helvetica-Bold');
    headers.forEach((header, i) => {
        doc.text(header, 50 + i * columnWidth, y, { width: columnWidth });
    });

    y += 20;
    doc.moveTo(50, y).lineTo(550, y).stroke();

    // Table rows
    doc.font('Helvetica');
    data.forEach((row, rowIndex) => {
        let maxRowHeight = 20;

        // Calculate max height for this row
        headers.forEach((header, i) => {
            const value = row[header] !== undefined ? String(row[header]) : '';
            const height = doc.heightOfString(value, { width: columnWidth - 10 }); // -10 for padding
            if (height > maxRowHeight) {
                maxRowHeight = height;
            }
        });

        y += 20; // Space before row
        if (y + maxRowHeight > 750) {
            doc.addPage();
            y = 50;
        }

        headers.forEach((header, i) => {
            const value = row[header] !== undefined ? String(row[header]) : '';
            doc.text(value, 50 + i * columnWidth, y, { width: columnWidth - 10 });
        });

        y += maxRowHeight - 10; // Adjust for the initial +20 and the actual height drawn
    });

    doc.end();
};

