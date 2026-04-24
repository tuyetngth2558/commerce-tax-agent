export function formatVnd(value) {
  return new Intl.NumberFormat("vi-VN").format(Number(value || 0));
}

export function parseVnd(input) {
  const clean = String(input ?? "").replace(/[^\d]/g, "");
  return Number(clean || 0);
}

export function formatCurrency(value, symbol = "đ") {
  const num = Number(value || 0);
  return `${new Intl.NumberFormat("vi-VN").format(num)} ${symbol}`;
}
