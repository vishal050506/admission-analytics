export const formatNumber = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
};

export const formatCurrency = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatCompactCurrency = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  if (abs >= 1e7) {
    return `₹${(num / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `₹${(num / 1e5).toFixed(2)} L`;
  }
  return formatCurrency(num);
};

export const formatPercent = (value, decimals = 1) => {
  const num = Number(value) || 0;
  return `${num.toFixed(decimals)}%`;
};

export const formatCompact = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(num);
};
