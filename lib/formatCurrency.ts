
export const formatCurrency = (amount: number, currency?: string): string => {
try {
    
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
} catch {
    const formattedAmount = amount.toFixed(2);
    return `${currency} ${formattedAmount}`;
}
}