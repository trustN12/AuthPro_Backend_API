// import { generateAIResponse } from "../services/ai.service.js";

// async function testAIService() {
//   try {
//     console.log("Starting AuthPro AI service test...");

//     const startTime = Date.now();

//     const prompt =
//       "Give me 3 short and simple account security tips.";

//     const response = await generateAIResponse(prompt);

//     const duration = (Date.now() - startTime) / 1000;

//     console.log("\nAI Response:\n");
//     console.log(response);

//     console.log(`\nResponse time: ${duration} seconds`);
//     console.log("AI service test passed successfully!");

//   } catch (error) {
//     console.error("AI service test failed:", error.message);
//     process.exitCode = 1;
//   }
// }

// testAIService();



import { generateSecurityReport } from "../services/ai.service.js";

async function testAIService() {
  try {
    console.log("Starting advanced AI service test...\n");

    const securityData = {
      emailVerified: true,
      accountActive: true,
      activeSessions: 7,
      otherActiveSessions: 6,
    };

    const result = await generateSecurityReport(securityData);

    console.log(
      JSON.stringify(result, null, 2)
    );

    console.log("\nAdvanced AI service test passed!");

  } catch (error) {
    console.error("AI test failed:", error.message);

    process.exitCode = 1;
  }
}

testAIService();