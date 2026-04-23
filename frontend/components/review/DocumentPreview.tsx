export default function DocumentPreview() {
  return (
    <div className="app-card flex min-h-[520px] items-center justify-center p-6">
      <div className="text-center">
        <div className="mx-auto mb-4 h-20 w-16 rounded bg-stone-200" />
        <h3 className="text-lg font-bold">Invoice Preview</h3>
        <p className="app-muted mt-2 text-sm">
          Preview placeholder. You can replace this with a real image preview later.
        </p>
      </div>
    </div>
  );
}