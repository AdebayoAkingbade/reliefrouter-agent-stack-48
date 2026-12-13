import { z } from "zod";

export const ScenarioIdSchema = z.literal("lower-koba-flood");

export const UrgencySchema = z.enum(["critical", "high", "watch"]);

export const CommunitySchema = z.object({
  id: z.string().min(2).max(32),
  name: z.string().min(2).max(80),
  population: z.number().int().positive(),
  waterRunwayDays: z.number().nonnegative().max(60),
  medicalKitsRequested: z.number().int().nonnegative(),
  urgency: UrgencySchema,
  fieldNote: z.string().min(2).max(240),
});

export const WarehouseSchema = z.object({
  id: z.string().min(2).max(32),
  name: z.string().min(2).max(80),
  waterUnits: z.number().int().nonnegative(),
  medicalKits: z.number().int().nonnegative(),
  status: z.enum(["operational", "limited"]),
});

export const ScenarioSchema = z.object({
  id: ScenarioIdSchema,
  title: z.string().min(2).max(120),
  region: z.string().min(2).max(120),
  event: z.string().min(2).max(120),
  snapshot: z.string().min(2).max(80),
  overview: z.string().min(2).max(360),
  communities: z.array(CommunitySchema).length(3),
  warehouses: z.array(WarehouseSchema).length(2),
});

export const InvestigationRequestSchema = z
  .object({
    scenarioId: ScenarioIdSchema,
  })
  .strict();

export const AssessmentOutputShapeSchema = z
  .object({
    summary: z.string().min(1).max(700),
    communityPriorities: z
      .array(
        z
          .object({
            communityId: z.string().min(2).max(32),
            priority: z.enum(["critical", "high", "watch"]),
            rationale: z.string().min(1).max(360),
          })
          .strict(),
      )
      .length(3),
    riskSignals: z
      .array(
        z
          .object({
            title: z.string().min(1).max(100),
            detail: z.string().min(1).max(360),
            severity: z.enum(["critical", "high", "watch"]),
          })
          .strict(),
      )
      .min(1)
      .max(4),
    recommendedChecks: z.array(z.string().min(1).max(360)).min(1).max(4),
    informationGaps: z.array(z.string().min(1).max(240)).min(1).max(4),
    confidence: z.enum(["low", "moderate", "high"]),
  })
  .strict();

export const AssessmentSchema = AssessmentOutputShapeSchema.superRefine(
  (assessment, context) => {
    const ids = assessment.communityPriorities.map(
      (priority) => priority.communityId,
    );

    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        message: "Community priorities must use unique community IDs.",
        path: ["communityPriorities"],
      });
    }

    const allowedIds = new Set(["mavuno", "reka", "nyota"]);
    for (const [index, id] of ids.entries()) {
      if (!allowedIds.has(id)) {
        context.addIssue({
          code: "custom",
          message: "Community priority references an unknown community.",
          path: ["communityPriorities", index, "communityId"],
        });
      }
    }
  },
);

export const ProvenanceSchema = z
  .object({
    simulatedScenario: z.literal(true),
    externalSourcesConsulted: z.literal(false),
    note: z.string().min(1).max(240),
    model: z.string().min(1).max(120),
    generatedAt: z.string().datetime(),
  })
  .strict();

export const InvestigationResponseSchema = z
  .object({
    assessment: AssessmentSchema,
    provenance: ProvenanceSchema,
  })
  .strict();

export type Scenario = z.infer<typeof ScenarioSchema>;
export type InvestigationResponse = z.infer<typeof InvestigationResponseSchema>;
