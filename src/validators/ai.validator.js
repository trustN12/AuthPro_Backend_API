import { z } from "zod";

const recommendationSchema = z.object({
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),

  title: z.string().trim().min(5).max(150),

  rationale: z.string().trim().min(10).max(600),

  action: z.string().trim().min(10).max(500),
}).strict();

export const securityReportSchema = z.object({
  executiveSummary: z.string()
    .trim()
    .min(20)
    .max(1000),

  securityObservations: z.array(
    z.string().trim().min(10).max(500)
  ).length(3),

  potentialExposures: z.array(
    z.string().trim().min(10).max(500)
  ).length(2),

  recommendations: z.array(
    recommendationSchema
  ).length(3),

  finalAssessment: z.string()
    .trim()
    .min(20)
    .max(1000),
}).strict();