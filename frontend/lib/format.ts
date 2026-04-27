export function formatCurrency(value: number | undefined | null) {
  return new Intl.NumberFormat("vi-VN").format(value ?? 0);
}