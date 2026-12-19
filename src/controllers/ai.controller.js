import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import { generateAIResponse } from "../services/ai.service.js";

export async function analyzeAccountSecurity(req, res, next) {
  try {
    const userId = req.user.id;

    // 1. Get account information
    const user = await User.findById(userId)
      .select("isEmailVerified isActive")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 2. Count active sessions
    const activeSessions = await Session.countDocuments({
      user: userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    // 3. Prepare safe account information
    const securityData = {
      emailVerified: user.isEmailVerified,
      accountActive: user.isActive,
      activeSessions,
      otherActiveSessions: Math.max(0, activeSessions - 1),
    };

    // 4. Prepare AI prompt
    const prompt = `
You are AuthPro's account security assistant.

Analyze the following account information:

${JSON.stringify(securityData, null, 2)}

Instructions:
- Use simple English.
- Explain the current account security status.
- Explain whether the user should review active sessions.
- Provide 4 practical security recommendations.
- Multiple sessions do not prove unauthorized access.
- Do not invent security incidents.
- Do not claim that the account is completely secure.
- Do not claim that AuthPro supports two-factor authentication.
- Keep the response under 150 words.
`;

    // 5. Generate AI security report
    const securityReport = await generateAIResponse(prompt);

    // 6. Return response
    return res.status(200).json({
      success: true,
      message: "AI security analysis completed",
      data: {
        securityData,
        securityReport,
        generatedAt: new Date().toISOString(),
      },
    });

  } catch (error) {
    next(error);
  }
}