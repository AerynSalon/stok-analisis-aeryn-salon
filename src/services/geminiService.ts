import { GoogleGenAI, Type } from "@google/genai";

// Initialize the Gemini API client
// The platform injects process.env.GEMINI_API_KEY automatically
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ShopeePriceResult {
  price: string;
  link: string;
}

export async function fetchShopeePrice(productName: string): Promise<ShopeePriceResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Cari harga satuan termurah untuk produk kecantikan/salon "${productName}" di Shopee Indonesia (shopee.co.id). Berikan estimasi harga termurah dalam format Rupiah.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            price: {
              type: Type.STRING,
              description: "Estimasi harga termurah dalam format Rupiah (contoh: Rp 50.000)",
            }
          },
          required: ["price"],
        },
      },
    });
    
    const text = response.text;
    // Default fallback: URL pencarian Shopee
    let productLink = `https://shopee.co.id/search?keyword=${encodeURIComponent(productName)}`;
    
    // Coba ekstrak link produk asli dari metadata pencarian Google (Grounding)
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && chunks.length > 0) {
      for (const chunk of chunks) {
        if (chunk.web?.uri && chunk.web.uri.includes('shopee.co.id') && !chunk.web.uri.includes('/search')) {
          productLink = chunk.web.uri;
          break; // Ambil link valid pertama yang ditemukan
        }
      }
    }
    
    if (text) {
      const result = JSON.parse(text);
      return {
        price: result.price || "Tidak ditemukan",
        link: productLink
      };
    }
    return { price: "Tidak ditemukan", link: productLink };
  } catch (error) {
    console.error("Error fetching price from Gemini:", error);
    throw new Error("Gagal mengambil harga");
  }
}
