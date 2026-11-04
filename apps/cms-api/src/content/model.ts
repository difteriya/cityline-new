import { z } from "zod";
import { DomainError } from "../domain/model.js";
import {
  validatePage,
  coreManifests,
  type Manifest,
} from "@cityline/page-renderer";

export interface ContentDefinition {
  typeKey: string;
  label: string;
  builder: boolean;
  builderRegistry?: readonly Manifest[];
  defaultPayload?: Record<string, unknown>;
  validate(payload: unknown): void;
  fields?: Array<{
    key: string;
    label: string;
    kind: "text" | "textarea" | "number" | "money" | "boolean" | "date" | "json";
    required?: boolean;
    referenceTypeKey?: string;
  }>;
}
const localeText = z
  .object({
    az: z.string().trim().min(1).max(240),
    ru: z.string().max(240).nullable().optional(),
    en: z.string().max(240).nullable().optional(),
  })
  .strict();
export const draftSchema = z
  .object({
    typeKey: z.string().regex(/^[a-z][a-z0-9-]*\.[a-z][a-zA-Z0-9-]*$/),
    slug: z
      .string()
      .max(180)
      .refine(
        (v) => v === "" || /^[\p{L}\p{N}]+(?:[-/][\p{L}\p{N}]+)*$/u.test(v),
      ),
    title: localeText,
    payload: z.record(z.string(), z.unknown()),
    localeApprovals: z
      .object({ az: z.boolean(), ru: z.boolean(), en: z.boolean() })
      .strict(),
  })
  .strict();
export type ContentDraft = z.infer<typeof draftSchema>;

export function validateDraft(
  input: unknown,
  definitions: readonly ContentDefinition[],
): ContentDraft {
  const draft = draftSchema.parse(input);
  const definition = definitions.find((d) => d.typeKey === draft.typeKey);
  if (!definition)
    throw new DomainError(
      422,
      "UNKNOWN_CONTENT_TYPE",
      "Content type not registered",
    );
  const seen = new Set<object>();
  const walk = (v: unknown, depth = 0): void => {
    if (depth > 14)
      throw new DomainError(422, "CONTENT_DEPTH", "Content too deep");
    if (v && typeof v === "object") {
      if (seen.has(v))
        throw new DomainError(422, "CONTENT_CYCLE", "Content cycle");
      seen.add(v);
      for (const [k, child] of Object.entries(v)) {
        if (["__proto__", "constructor", "prototype"].includes(k))
          throw new DomainError(422, "CONTENT_KEY", "Invalid content key");
        walk(child, depth + 1);
      }
      seen.delete(v);
    } else if (
      v !== null &&
      !["string", "number", "boolean"].includes(typeof v)
    )
      throw new DomainError(422, "CONTENT_VALUE", "JSON required");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new DomainError(422, "CONTENT_VALUE", "Finite number required");
  };
  walk(draft.payload);
  if (
    definition.builder &&
    !validatePage(
      draft.payload.builderPage,
      definition.builderRegistry ?? coreManifests,
    ).canPublish
  )
    throw new DomainError(422, "BUILDER_INVALID", "Builder JSON invalid");
  if (Buffer.byteLength(JSON.stringify(draft)) > 60000)
    throw new DomainError(422, "CONTENT_SIZE", "Content exceeds 60 KB");
  try {
    definition.validate(draft.payload);
  } catch {
    throw new DomainError(
      422,
      "CONTENT_INVALID",
      "Content does not match registered schema",
    );
  }
  return structuredClone(draft);
}
