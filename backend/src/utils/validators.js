export const validateMaterial = (data) => {
    const errors = [];

    if (!data.name || data.name.trim().length === 0) {
        errors.push('Name is required');
    }

    if (!data.category || !['raw_materials', 'packaging', 'finished_goods', 'other'].includes(data.category)) {
        errors.push('Valid category is required');
    }

    if (!data.unit || data.unit.trim().length === 0) {
        errors.push('Unit is required');
    }

    if (data.current_balance !== undefined && isNaN(data.current_balance)) {
        errors.push('Current balance must be a number');
    }

    if (data.min_threshold !== undefined && isNaN(data.min_threshold)) {
        errors.push('Minimum threshold must be a number');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

export const validateTakeOut = (data) => {
    const errors = [];

    if (!data.quantity || isNaN(data.quantity) || data.quantity <= 0) {
        errors.push('Valid quantity is required');
    }

    if (!data.purpose || data.purpose.trim().length === 0) {
        errors.push('Purpose is required');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

export const validateVerification = (data) => {
    const errors = [];

    if (!data.material_id || isNaN(data.material_id)) {
        errors.push('Material ID is required');
    }

    if (data.verified_quantity === undefined || data.verified_quantity === null || isNaN(data.verified_quantity) || data.verified_quantity < 0) {
        errors.push('Valid verified quantity is required');
    }

    if (!data.employee_name || data.employee_name.trim().length === 0) {
        errors.push('Employee name is required');
    }

    if (!data.employee_id || data.employee_id.trim().length === 0) {
        errors.push('Employee ID is required');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

