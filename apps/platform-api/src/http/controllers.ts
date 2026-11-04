import { Controller, Get, Post, Patch, Req, Res, Param, Body, Query, Headers, Inject, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { PlatformService, customerProject, expectedVersion } from '../application/platform.js';
import { Pagination } from './pagination.js';
import { SessionGuard, OwnerGuard, type AuthenticatedRequest } from './security.js';
import * as schemas from './schemas.js';
const etag = (reply: FastifyReply, version: number) => reply.header('ETag', `"${version}"`);

@Controller()
@UseGuards(SessionGuard, OwnerGuard)
export class OwnerController {
  constructor(@Inject(PlatformService) private readonly service: PlatformService, @Inject(Pagination) private readonly pagination: Pagination) {}
  @Get('customers')
  async customers(@Req() req: AuthenticatedRequest, @Query() input: unknown) {
    const query = schemas.listQuery.parse(input); const scope = `${req.actor.id}:customers`;
    return this.pagination.page(await this.service.customers(req.actor, query.limit + 1, this.pagination.decode(query.cursor, scope)), query.limit, scope);
  }
  @Post('customers')
  async createCustomer(@Req() req: AuthenticatedRequest, @Body() input: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.createCustomer(req.actor, schemas.customerCreate.parse(input)); etag(reply, result.version); return result;
  }
  @Get('customers/:id')
  async customer(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.customer(req.actor, schemas.idSchema.parse(id)); etag(reply, result.version); return result;
  }
  @Patch('customers/:id')
  async updateCustomer(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() input: unknown, @Headers('if-match') match: string | undefined, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.updateCustomer(req.actor, schemas.idSchema.parse(id), schemas.customerUpdate.parse(input), expectedVersion(match)); etag(reply, result.version); return result;
  }
  @Get('projects')
  async projects(@Req() req: AuthenticatedRequest, @Query() input: unknown) {
    const query = schemas.listQuery.parse(input); const scope = `${req.actor.id}:projects`;
    return this.pagination.page(await this.service.projects(req.actor, query.limit + 1, this.pagination.decode(query.cursor, scope)), query.limit, scope);
  }
  @Post('projects')
  async createProject(@Req() req: AuthenticatedRequest, @Body() input: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.createProject(req.actor, schemas.projectCreate.parse(input)); etag(reply, result.version); return result;
  }
  @Get('projects/:id')
  async project(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.project(req.actor, schemas.idSchema.parse(id)); etag(reply, result.version); return result;
  }
  @Patch('projects/:id')
  async updateProject(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() input: unknown, @Headers('if-match') match: string | undefined, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.updateProject(req.actor, schemas.idSchema.parse(id), schemas.projectUpdate.parse(input), expectedVersion(match)); etag(reply, result.version); return result;
  }
  @Post('customers/:id/users')
  createUser(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() input: unknown) { return this.service.createUser(req.actor, schemas.idSchema.parse(id), schemas.userCreate.parse(input)); }
  @Get('users/:id')
  async user(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.user(req.actor, schemas.idSchema.parse(id)); etag(reply, result.version); return result;
  }
  @Patch('users/:id')
  async updateUser(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() input: unknown, @Headers('if-match') match: string | undefined, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.setUserActive(req.actor, schemas.idSchema.parse(id), schemas.userUpdate.parse(input).active, expectedVersion(match)); etag(reply, result.version); return result;
  }
  @Get('customers/:customerId/memberships/:userId')
  async membership(@Req() req: AuthenticatedRequest, @Param('customerId') customerId: string, @Param('userId') userId: string, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.membership(req.actor, schemas.idSchema.parse(customerId), schemas.idSchema.parse(userId)); etag(reply, result.version); return result;
  }
  @Patch('customers/:customerId/memberships/:userId')
  async updateMembership(@Req() req: AuthenticatedRequest, @Param('customerId') customerId: string, @Param('userId') userId: string, @Body() input: unknown, @Headers('if-match') match: string | undefined, @Res({ passthrough: true }) reply: FastifyReply) {
    const result = await this.service.setMembership(req.actor, schemas.idSchema.parse(customerId), schemas.idSchema.parse(userId), schemas.membershipUpdate.parse(input), expectedVersion(match)); etag(reply, result.version); return result;
  }
}

@Controller('customer')
@UseGuards(SessionGuard)
export class CustomerController {
  constructor(@Inject(PlatformService) private readonly service: PlatformService, @Inject(Pagination) private readonly pagination: Pagination) {}
  @Get('projects')
  async projects(@Req() req: AuthenticatedRequest, @Query() input: unknown) {
    const query = schemas.listQuery.parse(input); const scope = `${req.actor.id}:customer-projects`;
    const result = this.pagination.page(await this.service.projects(req.actor, query.limit + 1, this.pagination.decode(query.cursor, scope)), query.limit, scope);
    return { items: result.items.map(customerProject), page: result.page };
  }
  @Get('projects/:id')
  async project(@Req() req: AuthenticatedRequest, @Param('id') id: string) { return customerProject(await this.service.project(req.actor, schemas.idSchema.parse(id))); }
}

@Controller('me')
@UseGuards(SessionGuard)
export class MeController {
  @Get()
  me(@Req() req: AuthenticatedRequest) { return req.actor; }
}
