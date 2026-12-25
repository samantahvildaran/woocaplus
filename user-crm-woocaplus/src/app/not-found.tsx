// app/not-found.tsx
import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="flex h-dvh items-center justify-center bg-bg-page p-4 text-center">
      <div className="flex flex-col gap-4">
        <div className="mb-2 flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-text-primary">
            صفحه پیدا نشد
          </h1>
          <p className="text-sm text-text-secondary">
            لینک ممکن است جابه‌جا شده باشد.
          </p>
        </div>
        <Button href="/" variant="primary" size="lg">
          بازگشت به داشبورد
        </Button>
      </div>
    </main>
  );
}
