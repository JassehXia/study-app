/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { UploadButton } from "@uploadthing/react";
import { OurFileRouter } from "@/app/api/uploadthing/core";

interface PDFUploadButtonProps {
  onUploadComplete?: (pdfUrl: string, fileName: string) => void;
}

export default function PDFUploadButton({ onUploadComplete }: PDFUploadButtonProps) {
  return (
    <div className="inline-block">
      <UploadButton<OurFileRouter, "pdfUploader">
        endpoint="pdfUploader"
        onClientUploadComplete={async (res) => {
          if (!res || res.length === 0) {
            alert("Upload failed.");
            return;
          }

          const pdf = res[0] as any;
          console.log("UploadThing response:", pdf);

          const pdfUrl = pdf.fileUrl || pdf.url || pdf.ufsUrl;
          const fileName = pdf.fileName || pdf.name || "uploaded.pdf";

          if (!pdfUrl) {
            alert("Upload failed: PDF URL missing. Check console for response.");
            return;
          }

          if (onUploadComplete) await onUploadComplete(pdfUrl, fileName);

          try {
            const response = await fetch("/api/upload/create-flashcards", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ pdfUrl }),
            });

            if (!response.ok) {
              const errData = await response.json();
              throw new Error(errData.error || `Failed to generate flashcards: ${response.status}`);
            }

            const data = await response.json();
            console.log("Flashcards generated:", data);
            alert("Flashcards successfully generated!");
          } catch (err: any) {
            console.error(err);
            alert(`Error generating flashcards: ${err.message}`);
          }
        }}
        onUploadError={(e) => alert(`Upload Error: ${e.message}`)}
        className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600"
      />
    </div>
  );
}
