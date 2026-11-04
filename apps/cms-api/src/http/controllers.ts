import { Controller, Get, Post, Patch, Req, Res, Param, Body, Query, Headers, Inject, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { CmsService } from '../application/cms.js';
import { expectedVersion } from '../domain/model.js';
import { Pagination } from './pagination.js';
import { SessionGuard, type AuthenticatedRequest } from './security.js';
import * as schemas from './schemas.js';
const etag = (reply: FastifyReply, version: number) => reply.header('ETag', `"${version}"`);
@Controller()
@UseGuards(SessionGuard)
export class CmsController {
  constructor(@Inject(CmsService) private readonly service: CmsService, @Inject(Pagination) private readonly pagination: Pagination) {}
  @Get('me') me(@Req() req: AuthenticatedRequest) { return { user: req.actor }; }
  @Get('installation')
  async installation(@Req() req: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) { const v = await this.service.installation(req.actor); etag(reply, v.version); return v; }
  @Get('settings')
  settings(@Req() req: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) { return this.installation(req, reply); }
  @Patch('settings')
  async updateSettings(@Req() req: AuthenticatedRequest, @Body() input: unknown, @Headers('if-match') match: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const v = await this.service.settings(req.actor, expectedVersion(match), schemas.settingsUpdate.parse(input)); etag(reply, v.version); return v;
  }
  @Get('admins')
  async admins(@Req() req: AuthenticatedRequest, @Query() input: unknown) {
    const q = schemas.listQuery.parse(input), scope = `${req.actor.id}:admins:createdAt,id`;
    return this.pagination.page(await this.service.admins(req.actor, q.limit + 1, this.pagination.decode(q.cursor, scope)), q.limit, scope);
  }
  @Post('admins')
  async create(@Req() req: AuthenticatedRequest, @Body() input: unknown, @Res({ passthrough: true }) reply: FastifyReply) { const v = await this.service.createAdmin(req.actor, schemas.adminCreate.parse(input)); etag(reply, v.version); return v; }
  @Get('admins/:id')
  async admin(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Res({ passthrough: true }) reply: FastifyReply) { const v = await this.service.admin(req.actor, schemas.id.parse(id)); etag(reply, v.version); return v; }
  @Patch('admins/:id')
  async update(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() input: unknown, @Headers('if-match') match: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const v = await this.service.updateAdmin(req.actor, schemas.id.parse(id), expectedVersion(match), schemas.adminUpdate.parse(input)); etag(reply, v.version); return v;
  }
  @Get('content-types') types(@Req() req: AuthenticatedRequest) { return this.service.contentTypes(req.actor); }
  @Get('modules') modules(@Req() req: AuthenticatedRequest) { return this.service.modules(req.actor); }
}
