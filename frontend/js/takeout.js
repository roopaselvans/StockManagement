import api from './api.js';

export function showTakeOutModal(material) {
    const modal = document.getElementById('takeOutModal');
    const availableStockInput = document.getElementById('availableStock');
    
    availableStockInput.value = `${material.current_balance} ${material.unit}`;
    modal.style.display = 'block';
}

export async function handleTakeOut(materialId, data) {
    try {
        const response = await api.post(`/materials/${materialId}/take-out`, data);
        return response;
    } catch (error) {
        // Handle specific error for insufficient stock
        if (error.message.includes('exceeds available stock') || error.message.includes('409')) {
            throw new Error('Requested quantity exceeds available stock.');
        }
        throw error;
    }
}

