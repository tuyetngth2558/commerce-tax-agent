/** Định dạng tiền VND hiển thị */
export function formatVnd(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) return '0 đ';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(value)))} đ`;
}

export function formatNumberVi(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) return '0';
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(value)));
}
