import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API Key not found. Mocking response.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateChristmasMessage = async (giver: string, receiver: string): Promise<string> => {
  const client = getClient();
  
  if (!client) {
    return `¡Ho Ho Ho ${giver}! Tu amigo secreto es alguien muy especial...`;
  }

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are Santa Claus. Write a very short, festive, rhyming riddle (max 2 lines) in Spanish for ${giver} about their secret santa recipient named "${receiver}", but don't say the name "${receiver}" yet! Just hint at a surprise. Be cheerful and magical.`,
      config: {
        temperature: 0.7,
      }
    });

    return response.text || "¡La magia de la Navidad está aquí!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "¡Los duendes están trabajando duro en tu regalo!";
  }
};

export const generateRevealMessage = async (receiver: string): Promise<string> => {
    const client = getClient();
    if (!client) return `¡Es ${receiver}!`;

    try {
        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `You are Santa Claus. Write a short, enthusiastic 1-sentence congratulation in Spanish announcing that the secret friend is "${receiver}". Use emojis.`,
        });
        return response.text || `¡Es ${receiver}!`;
    } catch (e) {
        return `¡Es ${receiver}!`;
    }
}