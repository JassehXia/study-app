"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import FlashcardInputCard from "@/app/components/FlashcardInputCard";
import { useRouter } from "next/navigation";
import PDFUploadButton from "@/app/components/PDFUploadButton";

interface SavedFlashcard {
  id: string;
  question: string;
  answer: string;
}

function parseFlashcards(notes: string): SavedFlashcard[] {
  return notes
    .split(/\n\s*\n/)
    .map(card => card.trim())
    .filter(Boolean)
    .map(card => {
      const lines = card.split("\n").map(l => l.trim()).filter(Boolean);
      if (lines.length >= 2) return { id: "", question: lines[0], answer: lines.slice(1).join("\n") };
      return { id: "", question: lines[0], answer: "" };
    });
}

export default function UploadFlashcardsPage() {
  const { user } = useUser();
  const router = useRouter();

  const [flashcards, setFlashcards] = useState<SavedFlashcard[]>([{ id: "", question: "", answer: "" }]);
  const [setTitle, setSetTitle] = useState("");
  const [setDescription, setSetDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateFlashcard = (index: number, field: "question" | "answer", value: string) => {
    const updated = [...flashcards];
    updated[index][field] = value.trimStart();
    setFlashcards(updated);
  };

  const removeFlashcard = (index: number) => setFlashcards(flashcards.filter((_, i) => i !== index));
  const addFlashcard = () => setFlashcards([...flashcards, { id: "", question: "", answer: "" }]);

  // ✅ Called when PDFUploadButton completes an upload
  const handlePDFUploadComplete = async (pdfUrl: string, fileName: string) => {
    if (!user) {
      setError("You must be logged in to generate flashcards.");
      return;
    }

    setError(null);
    setLoading(true);
    setFlashcards([]);
    setSetTitle(fileName.replace(/\.[^/.]+$/, ""));
    setSetDescription("Flashcards generated from PDF");

    try {
      const res = await fetch("/api/upload/create-flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdfUrl }),
      });

      if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
      const data: { flashcards: string } = await res.json();
      const parsed = parseFlashcards(data.flashcards);

      setFlashcards(parsed.length > 0 ? parsed : [{ id: "", question: "", answer: "" }]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/flashcards/create-flashcard-set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clerkId: user.id,
          title: setTitle || "Untitled Set",
          description: setDescription,
          flashcards: flashcards.filter(fc => fc.question && fc.answer),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to save flashcards");
      }

      router.push("/dashboard");
      setFlashcards([{ id: "", question: "", answer: "" }]);
      setSetTitle("");
      setSetDescription("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error occurred while saving");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-green-50 p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-4xl font-bold text-blue-700">Upload PDF & Create Flashcards</h1>

        {/* Upload PDF using UploadThing */}
        <PDFUploadButton onUploadComplete={handlePDFUploadComplete} />

        {loading && <p className="text-blue-700 mt-2">Processing PDF...</p>}
        {error && <p className="text-red-600 mt-2">{error}</p>}

        {/* Flashcard editing */}
        {flashcards.length > 0 && (
          <div className="space-y-4 mt-6">
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Set Title"
                className="w-full p-3 border border-blue-300 rounded-lg"
                value={setTitle}
                onChange={(e) => setSetTitle(e.target.value)}
              />
              <textarea
                placeholder="Set Description"
                className="w-full p-3 border border-blue-300 rounded-lg"
                value={setDescription}
                onChange={(e) => setSetDescription(e.target.value)}
              />
            </div>

            {flashcards.map((fc, i) => (
              <FlashcardInputCard
                key={i}
                index={i}
                question={fc.question}
                answer={fc.answer}
                onChange={updateFlashcard}
                onDelete={removeFlashcard}
              />
            ))}

            <div className="flex gap-4 mt-4">
              <Button onClick={addFlashcard} className="bg-blue-100 text-blue-700">Add Flashcard</Button>
              <Button
                onClick={handleSave}
                className="bg-green-500 text-white"
                disabled={saving || flashcards.length === 0}
              >
                {saving ? "Saving..." : "Save All Flashcards"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
