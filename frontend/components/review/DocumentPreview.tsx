export default function DocumentPreview() {
  return (
    <div className="flex min-h-[520px] items-center justify-center rounded-2xl bg-white p-6 shadow-sm">
      <div className="text-center">
        <div className="mx-auto mb-4 h-20 w-16 rounded bg-stone-200" />
        <h3 className="text-lg font-bold">Invoice Preview</h3>
        <p className="mt-2 text-sm text-stone-500">
          Image preview will be rendered here (OCR input).
        </p>
      </div>
    </div>
  );
}