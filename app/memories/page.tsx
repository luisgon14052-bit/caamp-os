import UploadForm from "@/components/memories/upload-form";

export default function MemoriesPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-xl px-6 py-20">
        <div className="mb-12 space-y-4 text-center">
          <h1 className="text-5xl font-bold">
            ONE MONTH
          </h1>

          <h2 className="text-5xl font-bold">
            OF CAAMP
          </h2>

          <p className="text-white/60">
            Share your favorite memory ❤️
          </p>
        </div>

        <UploadForm />
      </div>
    </main>
  );
}