import ai from "./config/gemini.js";

async function testAI() {
  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL,
      contents: "Hello Gemini, welcome to Nexus AI!",
    });

    console.log(response.text);
  } catch (error) {
    console.error(error.message);
  }
}

testAI();