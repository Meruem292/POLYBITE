import { GoogleGenAI } from "@google/genai";

// Helper to convert File to Base64
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64Data = result.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = error => reject(error);
  });
};

export const generateVeoVideo = async (
  imageFile: File,
  prompt: string
): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key not found. Please select a key.");
    }

    const ai = new GoogleGenAI({ apiKey });
    const base64Image = await fileToBase64(imageFile);

    // Initial generation request
    console.log("Starting video generation...");
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt || "Cinematic shot of this object, high quality, 4k", 
      image: {
        imageBytes: base64Image,
        mimeType: imageFile.type,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p', // fast-generate-preview supports 720p
        aspectRatio: '9:16' // Portrait for mobile-style app
      }
    });

    // Polling loop
    console.log("Polling for completion...");
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5 seconds
      operation = await ai.operations.getVideosOperation({ operation: operation });
      console.log("Operation status:", operation.metadata);
    }

    if (operation.error) {
      throw new Error(`${operation.error.message || "Video generation failed"}`);
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    
    if (!videoUri) {
      throw new Error("No video URI returned from the API.");
    }

    // Append API key for access
    return `${videoUri}&key=${apiKey}`;

  } catch (error: any) {
    console.error("Veo generation error:", error);
    throw error;
  }
};