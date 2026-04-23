export default function AlertBanner({
  visible,
  title,
  message,
}: {
  visible: boolean;
  title: string;
  message: string;
}) {
  if (!visible) return null;

  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 shadow-sm">
      <div className="mb-1 text-sm font-bold text-red-800">{title}</div>
      <div className="text-sm text-red-700">{message}</div>
    </div>
  );
}