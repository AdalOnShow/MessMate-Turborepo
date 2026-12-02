import { ErrorCode } from '@repo/shared';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import {
  createMessSchema,
  updateMessSchema,
  createMealTypeSchema,
  updateMealTypeSchema,
  updateMemberRoleSchema,
  handoverManagerSchema,
  memberFiltersSchema,
  activityHistoryQuerySchema,
  formatZodError,
  type MemberFilters,
} from '@repo/shared';
import { AuthUser } from '../auth/auth.service';
import { MembershipGuard } from '../auth/guards/membership.guard';
import { Roles } from '../auth/guards/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { InvalidatesCache } from '../common/cache/cache.decorator';
import { MessesService } from './messes.service';

type AuthenticatedRequest = Request & {
  user?: AuthUser;
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateUuid(value: string, fieldName: string): string {
  if (!uuidRegex.test(value)) {
    throw new BadRequestException({
      message: 'Validation failed',
      details: { [fieldName]: `Invalid ${fieldName} format` },
    });
  }
  return value;
}

@Controller('messes')
@UseGuards(AuthGuard('jwt'))
export class MessesController {
  private readonly logger = new Logger(MessesController.name);

  constructor(private readonly messesService: MessesService) {}

  @Post()
  async createMess(
    @Req() req: AuthenticatedRequest,
    @Body() body: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessResponse;
  }> {
    const parsed = createMessSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodError(parsed.error);
      throw new BadRequestException({
        message: 'Validation failed',
        details: fieldErrors,
      });
    }

    const userId = req.user!.id;
    this.logger.log(`📮 POST /messes - user: ${userId}`);

    const data = await this.messesService.createMess(userId, parsed.data);

    this.logger.log(`✅ Mess created response: ${data.id}`);
    return {
      success: true,
      message: 'Mess created successfully',
      data,
    };
  }

  @Get('me')
  async getMyMess(@Req() req: AuthenticatedRequest): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessResponse | null;
  }> {
    const userId = req.user!.id;
    this.logger.log(`📮 GET /messes/me - user: ${userId}`);

    const data = await this.messesService.getMyMess(userId);

    return {
      success: true,
      message: 'Request completed successfully',
      data,
    };
  }

  @Get(':messId/members')
  @UseGuards(MembershipGuard)
  async getMembers(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Query() query: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessMemberWithUser[];
  }> {
    validateUuid(messId, 'messId');

    const userId = req.user!.id;
    this.logger.log(`📮 GET /messes/${messId}/members - user: ${userId}`);

    const parsed = memberFiltersSchema.safeParse(query ?? {});
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        details: formatZodError(parsed.error),
      });
    }
    const filters: MemberFilters = {};
    if (parsed.data.search) filters.search = parsed.data.search;
    if (parsed.data.role) filters.role = parsed.data.role;
    if (parsed.data.status) filters.status = parsed.data.status;

    const data = await this.messesService.getMembers(messId, filters);

    return {
      success: true,
      message: 'Request completed successfully',
      data,
    };
  }

  @Get(':messId/members/calculations')
  @UseGuards(MembershipGuard)
  async getMemberCalculations(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MemberCalculationList;
  }> {
    validateUuid(messId, 'messId');

    const userId = req.user!.id;
    this.logger.log(
      `📮 GET /messes/${messId}/members/calculations - user: ${userId}`,
    );

    const data = await this.messesService.getMemberCalculations(messId);

    return {
      success: true,
      message: 'Member calculations retrieved successfully',
      data,
    };
  }

  @Get(':messId/dashboard')
  @UseGuards(MembershipGuard)
  async getDashboard(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessDashboard;
  }> {
    validateUuid(messId, 'messId');

    const userId = req.user!.id;
    this.logger.log(`📮 GET /messes/${messId}/dashboard - user: ${userId}`);

    const data = await this.messesService.getDashboard(messId);

    return {
      success: true,
      message: 'Dashboard data retrieved successfully',
      data,
    };
  }

  @Get(':messId/member/me')
  @UseGuards(MembershipGuard)
  async getMemberDashboard(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MemberDashboard;
  }> {
    validateUuid(messId, 'messId');

    const userId = req.user!.id;
    this.logger.log(`📮 GET /messes/${messId}/member/me - user: ${userId}`);

    const data = await this.messesService.getMemberDashboard(messId, userId);

    return {
      success: true,
      message: 'Member dashboard retrieved successfully',
      data,
    };
  }

  /** Every activity of the mess, a page at a time (Activity page). */
  @Get(':messId/activities/history')
  @UseGuards(MembershipGuard)
  async getActivityHistory(
    @Param('messId') messId: string,
    @Query() query: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').ActivityHistoryPage;
  }> {
    validateUuid(messId, 'messId');
    const parsed = activityHistoryQuerySchema.safeParse(query ?? {});
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        details: formatZodError(parsed.error),
      });
    }
    const data = await this.messesService.getActivityHistory(
      messId,
      parsed.data,
    );
    return { success: true, message: 'Request completed successfully', data };
  }

  @Get(':messId/activities')
  @UseGuards(MembershipGuard)
  async getRecentActivities(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').ActivityLog[];
  }> {
    validateUuid(messId, 'messId');

    const userId = req.user!.id;
    this.logger.log(`📮 GET /messes/${messId}/activities - user: ${userId}`);

    const data = await this.messesService.getRecentActivities(messId, 10);

    return {
      success: true,
      message: 'Recent activities retrieved successfully',
      data,
    };
  }

  @Delete(':messId/members/:userId')
  @InvalidatesCache(['live', 'closed'])
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async removeMember(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Param('userId') userId: string,
  ): Promise<{
    success: true;
    message: string;
  }> {
    validateUuid(messId, 'messId');
    validateUuid(userId, 'userId');

    const actorId = req.user!.id;
    this.logger.log(
      `📮 DELETE /messes/${messId}/members/${userId} - actor: ${actorId}`,
    );

    await this.messesService.removeMember(messId, actorId, userId);

    return {
      success: true,
      message: 'Member removed successfully',
    };
  }

  @Patch(':messId/members/:userId/role')
  @InvalidatesCache(['live', 'closed'])
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async updateMemberRole(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Param('userId') userId: string,
    @Body() body: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessMemberWithUser;
  }> {
    validateUuid(messId, 'messId');
    validateUuid(userId, 'userId');

    const parsed = updateMemberRoleSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodError(parsed.error);
      throw new BadRequestException({
        message: 'Validation failed',
        details: fieldErrors,
      });
    }

    const actorId = req.user!.id;
    this.logger.log(
      `📮 PATCH /messes/${messId}/members/${userId}/role - actor: ${actorId}`,
    );

    const data = await this.messesService.updateMemberRole(
      messId,
      actorId,
      userId,
      parsed.data.role,
    );

    return {
      success: true,
      message: 'Member role updated successfully',
      data,
    };
  }

  /** Counts shown in the delete confirm step. Read-only. */
  @Get(':messId/delete-preview')
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async getDeletePreview(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ) {
    validateUuid(messId, 'messId');
    const data = await this.messesService.getDeletePreview(
      messId,
      req.user!.id,
    );
    return {
      success: true as const,
      message: 'Delete preview retrieved successfully',
      data,
    };
  }

  /**
   * Soft-deletes the mess. Only a manager who is the last active member may
   * do this (checked again in the service, not just by the guard).
   */
  @Delete(':messId')
  @InvalidatesCache(['live', 'closed'])
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async deleteMess(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{ success: true; message: string }> {
    validateUuid(messId, 'messId');
    const actorId = req.user!.id;
    this.logger.log(`📮 DELETE /messes/${messId} - actor: ${actorId}`);

    await this.messesService.deleteMess(messId, actorId);

    return { success: true, message: 'Mess deleted successfully' };
  }

  /** The caller leaves the mess. Managers are rejected (hand over first). */
  @Post(':messId/leave')
  @InvalidatesCache(['live', 'closed'])
  @UseGuards(MembershipGuard)
  async leaveMess(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{ success: true; message: string }> {
    validateUuid(messId, 'messId');
    const actorId = req.user!.id;
    this.logger.log(`📮 POST /messes/${messId}/leave - actor: ${actorId}`);

    await this.messesService.leaveMess(messId, actorId);

    return { success: true, message: 'You left the mess' };
  }

  /**
   * Hand the caller's manager role to another active member: they become
   * manager and the caller becomes a member, in one transaction.
   */
  @Post(':messId/handover')
  @InvalidatesCache(['live', 'closed'])
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async handoverManager(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Body() body: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessMemberWithUser;
  }> {
    validateUuid(messId, 'messId');

    const parsed = handoverManagerSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        details: formatZodError(parsed.error),
      });
    }

    const actorId = req.user!.id;
    this.logger.log(`📮 POST /messes/${messId}/handover - actor: ${actorId}`);

    const data = await this.messesService.handoverManager(
      messId,
      actorId,
      parsed.data.userId,
    );

    return {
      success: true,
      message: 'Manager role handed over successfully',
      data,
    };
  }

  @Get(':messId/meal-types')
  @UseGuards(MembershipGuard)
  async getMealTypes(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
  ): Promise<{
    success: true;
    message: string;
    data: {
      id: string;
      mess_id: string;
      name: string;
      value: number;
      is_active: boolean;
      created_at: string;
      updated_at: string;
    }[];
  }> {
    validateUuid(messId, 'messId');

    const userId = req.user!.id;
    this.logger.log(`📮 GET /messes/${messId}/meal-types - user: ${userId}`);

    const data = await this.messesService.getMealTypes(messId);

    return {
      success: true,
      message: 'Meal types retrieved successfully',
      data,
    };
  }

  @Post(':messId/meal-types')
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async createMealType(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Body() body: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MealTypeResponse;
  }> {
    validateUuid(messId, 'messId');

    const parsed = createMealTypeSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodError(parsed.error);
      throw new BadRequestException({
        message: 'Validation failed',
        details: fieldErrors,
      });
    }

    const actorId = req.user!.id;
    this.logger.log(`📮 POST /messes/${messId}/meal-types - actor: ${actorId}`);

    const data = await this.messesService.createMealType(
      messId,
      actorId,
      parsed.data,
    );

    return {
      success: true,
      message: 'Meal type created successfully',
      data,
    };
  }

  @Delete(':messId/meal-types/:mealTypeId')
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async deleteMealType(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Param('mealTypeId') mealTypeId: string,
  ): Promise<{
    success: true;
    message: string;
  }> {
    validateUuid(messId, 'messId');
    validateUuid(mealTypeId, 'mealTypeId');

    const actorId = req.user!.id;
    this.logger.log(
      `📮 DELETE /messes/${messId}/meal-types/${mealTypeId} - actor: ${actorId}`,
    );

    await this.messesService.deleteMealType(messId, mealTypeId, actorId);

    return {
      success: true,
      message: 'Meal type deleted successfully',
    };
  }

  @Patch(':messId')
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async updateMess(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Body() body: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MessResponse;
  }> {
    validateUuid(messId, 'messId');

    const parsed = updateMessSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodError(parsed.error);
      throw new BadRequestException({
        message: 'Validation failed',
        details: fieldErrors,
      });
    }

    if (Object.keys(parsed.data).length === 0) {
      throw new BadRequestException({
        message: 'No fields to update',
        code: ErrorCode.NO_CHANGES,
      });
    }

    const actorId = req.user!.id;
    this.logger.log(`📮 PATCH /messes/${messId} - actor: ${actorId}`);

    const data = await this.messesService.updateMess(
      messId,
      actorId,
      parsed.data,
    );

    return {
      success: true,
      message: 'Mess updated successfully',
      data,
    };
  }

  @Patch(':messId/meal-types/:mealTypeId')
  @UseGuards(RolesGuard)
  @Roles('MANAGER')
  async updateMealType(
    @Req() req: AuthenticatedRequest,
    @Param('messId') messId: string,
    @Param('mealTypeId') mealTypeId: string,
    @Body() body: unknown,
  ): Promise<{
    success: true;
    message: string;
    data: import('@repo/shared').MealTypeResponse;
  }> {
    validateUuid(messId, 'messId');
    validateUuid(mealTypeId, 'mealTypeId');

    const parsed = updateMealTypeSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodError(parsed.error);
      throw new BadRequestException({
        message: 'Validation failed',
        details: fieldErrors,
      });
    }

    if (Object.keys(parsed.data).length === 0) {
      throw new BadRequestException({
        message: 'No fields to update',
        code: ErrorCode.NO_CHANGES,
      });
    }

    const actorId = req.user!.id;
    this.logger.log(
      `📮 PATCH /messes/${messId}/meal-types/${mealTypeId} - actor: ${actorId}`,
    );

    const data = await this.messesService.updateMealType(
      messId,
      mealTypeId,
      actorId,
      parsed.data,
    );

    return {
      success: true,
      message: 'Meal type updated successfully',
      data,
    };
  }
}
