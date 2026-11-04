import {
  Controller,
  Get,
  Post,
  Patch,
  Inject,
  UseGuards,
  Req,
  Res,
  Param,
  Body,
  Headers,
  Query,
} from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { z } from "zod";
import { SessionGuard, type AuthenticatedRequest } from "../http/security.js";
import { expectedVersion } from "../domain/model.js";
import { ContentRepository } from "./repository.js";
import { validateDraft, type ContentDefinition } from "./model.js";
export const CONTENT_DEFINITIONS = Symbol("content-definitions");
const uuid = z.string().uuid();
const filter = z
  .object({
    typeKey: z.string().max(80).optional(),
    slug: z.string().max(180).optional(),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
  })
  .strict();
@Controller()
@UseGuards(SessionGuard)
export class ContentController {
  constructor(
    @Inject(ContentRepository) private readonly repository: ContentRepository,
    @Inject(CONTENT_DEFINITIONS)
    private readonly definitions: readonly ContentDefinition[],
  ) {}
  @Get("entry-types") types() {
    return {
      items: this.definitions.map(({ validate, ...definition }) => definition),
    };
  }
  @Get("entries") list(@Query() input: unknown) {
    const query = filter.parse(input);
    return this.repository.list(query.typeKey, query.offset);
  }
  @Get("entries/:id") async get(
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const value = await this.repository.get(uuid.parse(id));
    reply.header("ETag", `"${value.version}"`);
    return value;
  }
  @Post("entries") async create(
    @Req() req: AuthenticatedRequest,
    @Body() input: unknown,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const value = await this.repository.create(
      req.actor,
      validateDraft(input, this.definitions),
    );
    reply.header("ETag", `"${value.version}"`);
    return value;
  }
  @Patch("entries/:id") async save(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() input: unknown,
    @Headers("if-match") match: unknown,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const value = await this.repository.mutate(
      req.actor,
      uuid.parse(id),
      expectedVersion(match),
      "save",
      validateDraft(input, this.definitions),
    );
    reply.header("ETag", `"${value.version}"`);
    return value;
  }
  @Post("entries/:id/:action") async action(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Param("action") action: string,
    @Body() input: unknown,
    @Headers("if-match") match: unknown,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const allowed = z.enum(["publish", "unpublish", "restore"]).parse(action);
    const body = z
      .object({ revisionId: uuid.optional() })
      .strict()
      .parse(input ?? {});
    const entry = await this.repository.get(uuid.parse(id));
    validateDraft(
      {
        typeKey: entry.typeKey,
        slug: entry.slug,
        title: entry.title,
        payload: entry.payload,
        localeApprovals: entry.localeApprovals,
      },
      this.definitions,
    );
    const value = await this.repository.mutate(
      req.actor,
      id,
      expectedVersion(match),
      allowed,
      undefined,
      body.revisionId,
    );
    reply.header("ETag", `"${value.version}"`);
    return value;
  }
  @Get("entries/:id/revisions") revisions(@Param("id") id: string) {
    return this.repository.revisions(uuid.parse(id));
  }
}
@Controller("public")
export class PublishedContentController {
  constructor(
    @Inject(ContentRepository) private readonly repository: ContentRepository,
  ) {}
  @Get("entries") list(@Query() input: unknown) {
    const q = filter.parse(input);
    return this.repository.published(q.typeKey, q.slug, q.offset);
  }
}
