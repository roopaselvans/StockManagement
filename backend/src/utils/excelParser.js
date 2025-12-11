import xlsx from 'xlsx';
import Material from '../models/Material.js';
import Movement from '../models/Movement.js';

export const parseExcelFile = async (filePath, userId) => {
    try {
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(worksheet);

        const results = {
            success: [],
            errors: [],
            total: data.length
        };

        // Try to infer column mapping
        const firstRow = data[0];
        const columns = Object.keys(firstRow);
        
        // Common column name mappings
        const mappings = {
            name: ['name', 'material', 'item', 'product', 'material name'],
            category: ['category', 'type', 'material type'],
            unit: ['unit', 'uom', 'unit of measure'],
            current_balance: ['stock', 'quantity', 'balance', 'current stock', 'current balance', 'opening stock'],
            min_threshold: ['min', 'minimum', 'threshold', 'min threshold', 'reorder level'],
            purchase_price: ['price', 'cost', 'purchase price', 'unit price']
        };

        const columnMap = {};
        columns.forEach(col => {
            const lowerCol = col.toLowerCase();
            for (const [key, possibleNames] of Object.entries(mappings)) {
                if (possibleNames.some(name => lowerCol.includes(name))) {
                    columnMap[key] = col;
                    break;
                }
            }
        });

        // If no mapping found, try positional (first few columns)
        if (!columnMap.name && columns.length > 0) {
            columnMap.name = columns[0];
        }
        if (!columnMap.category && columns.length > 1) {
            columnMap.category = columns[1];
        }
        if (!columnMap.unit && columns.length > 2) {
            columnMap.unit = columns[2];
        }
        if (!columnMap.current_balance && columns.length > 3) {
            columnMap.current_balance = columns[3];
        }

        // Process each row
        for (const row of data) {
            try {
                const materialData = {
                    name: row[columnMap.name] || 'Unknown',
                    category: normalizeCategory(row[columnMap.category] || 'other'),
                    unit: row[columnMap.unit] || 'unit',
                    current_balance: parseFloat(row[columnMap.current_balance]) || 0,
                    min_threshold: parseFloat(row[columnMap.min_threshold]) || 0,
                    purchase_price: parseFloat(row[columnMap.purchase_price]) || 0
                };

                // Validate required fields
                if (!materialData.name || materialData.name === 'Unknown') {
                    results.errors.push({ row, error: 'Missing material name' });
                    continue;
                }

                // Create material
                const materialId = await Material.create(materialData);

                // Create opening balance movement if stock > 0
                if (materialData.current_balance > 0) {
                    await Movement.create({
                        material_id: materialId,
                        type: 'in',
                        quantity: materialData.current_balance,
                        reason: 'opening_balance',
                        reference: 'Imported from Excel',
                        created_by: userId
                    });
                }

                results.success.push({ id: materialId, name: materialData.name });
            } catch (error) {
                results.errors.push({ row, error: error.message });
            }
        }

        return results;
    } catch (error) {
        throw new Error(`Failed to parse Excel file: ${error.message}`);
    }
};

const normalizeCategory = (category) => {
    if (!category) return 'other';
    
    const lower = category.toLowerCase().trim();
    if (lower.includes('raw') || lower.includes('material')) return 'raw_materials';
    if (lower.includes('packaging') || lower.includes('package')) return 'packaging';
    if (lower.includes('finished') || lower.includes('product')) return 'finished_goods';
    return 'other';
};

