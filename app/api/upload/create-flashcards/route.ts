/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,});




export async function POST(req: Request) {
  try {
    const { pdfUrl } = await req.json();
    if (!pdfUrl)
      return NextResponse.json({ error: "Missing pdfUrl" }, { status: 400 });

    // OpenAI → read PDF + generate flashcards
    const completion = await client.responses.create({
      model: "gpt-4o-mini",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
               `Create concise flashcards for the pdf. Do it in such a format where each flashcard is separated by a double newline ex:
                    
                    {Question}
                    {Answer}
                    
                    {Question}
                    {Answer}

                    {Question}
                    {Answer}

                    -- Purely generate flashcards, no title or anything strictly that format as mentioned
                    -- No strange trailing spaces or symbols like $,#,%,^,&, etc..
                    -- If possible create at least 20 flashcards, the more the better
                    -- Try to get in as many definitions as possible that make sense
                    -- Don't halluinate information, only use whats in the pdf
                    :\n\n}`,
            },
            { type: "input_file", file_url: pdfUrl },
          ],
        },
      ],
    });


    

    const outputText = completion.output_text;

    // Save notes to Prisma
    /*const note = await prisma.note.create({
      data: {
        clerkId: TEST_USER_ID,
        title: "Notes from PDF",
        content: outputText,
        source: pdfUrl,
      },
    }); */

    return NextResponse.json({ success: true, flashcards: outputText });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
