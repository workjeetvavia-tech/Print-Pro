
import { GoogleGenAI, Type } from "@google/genai";
import { PrintFile } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzePrintQueue = async (files: PrintFile[]) => {
  if (files.length === 0) return null;

  const fileData = files.map(f => ({
    name: f.name,
    type: f.type,
    sizeKb: Math.round(f.size / 1024)
  }));

  const prompt = `Analyze this list of files for bulk printing and provide optimization advice. 
    Files: ${JSON.stringify(fileData)}
    Provide a professional summary and 3 specific recommendations for efficient bulk printing.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["summary", "recommendations"]
        }
      }
    });

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return null;
  }
};

export const generatePythonScript = async (files: PrintFile[]) => {
  const filePaths = files.map(f => `C:/Users/Downloads/${f.name}`);
  
  const prompt = `Write a complete Python script using the 'customtkinter' library for a desktop application.
    Requirements:
    1. GUI: Use 'customtkinter'. Include a scrollable frame for the file list, a 'Select Files' button, and a 'PRINT ALL' button.
    2. Feature: When 'PRINT ALL' is clicked, it MUST call a function that starts a NEW threading.Thread.
    3. Threading: The thread should run a function 'print_files_task(file_list)' that iterates through: ${JSON.stringify(filePaths)}.
    4. Feedback: Include a status label in the UI. Update it to 'Printing [filename]...' using 'app.after()' or direct configuration if handled correctly for threading.
    5. Print Logic: Use win32api.ShellExecute with the 'print' verb. Include a time.sleep(3) between files.
    6. Safety: Include a mock toggle or comments to print() the action first.
    7. Responsiveness: Ensure the UI does NOT freeze.
    Return ONLY the code block.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Script Error:", error);
    return "Error generating script. Please try again.";
  }
};
