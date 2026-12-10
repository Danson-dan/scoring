/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台管理接口，登录公开，其余接口统一校验管理员身份
 */
import { Body, Controller, Delete, Get, Ip, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AdminGuard } from '../../common/guards/admin.guard';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AdminService } from './admin.service';
import { AdminListQueryDto, AdminLoginDto, ReplyFeedbackDto, UpdateConfigDto, UpdateUserStatusDto } from './dto/admin.dto';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  /** 管理员登录 */
  @Public()
  @Post('auth/login')
  login(@Body() dto: AdminLoginDto, @Ip() ip: string) {
    return this.adminService.login(dto, ip);
  }

  /** 数据概览 */
  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  /** 用户列表 */
  @Get('users')
  getUsers(@Query() query: AdminListQueryDto) {
    return this.adminService.getUsers(query);
  }

  /** 启用/禁用用户 */
  @Patch('users/:id/status')
  updateUserStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
    @Ip() ip: string,
  ) {
    return this.adminService.updateUserStatus(id, dto.status, user.id, ip);
  }

  /** 房间列表 */
  @Get('rooms')
  getRooms(@Query() query: AdminListQueryDto) {
    return this.adminService.getRooms(query);
  }

  /** 强制关闭房间 */
  @Post('rooms/:id/close')
  closeRoom(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Ip() ip: string,
  ) {
    return this.adminService.closeRoom(id, user.id, ip);
  }

  /** 对局记录列表 */
  @Get('records')
  getRecords(@Query() query: AdminListQueryDto) {
    return this.adminService.getRecords(query);
  }

  /** 删除对局记录 */
  @Delete('records/:id')
  deleteRecord(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Ip() ip: string,
  ) {
    return this.adminService.deleteRecord(id, user.id, ip);
  }

  /** 应用配置列表 */
  @Get('configs')
  getConfigs() {
    return this.adminService.getConfigs();
  }

  /** 更新应用配置 */
  @Put('configs/:key')
  updateConfig(
    @CurrentUser() user: AuthUser,
    @Param('key') key: string,
    @Body() dto: UpdateConfigDto,
    @Ip() ip: string,
  ) {
    return this.adminService.updateConfig(key, dto, user.id, ip);
  }

  /** 意见反馈列表 */
  @Get('feedbacks')
  getFeedbacks(@Query() query: AdminListQueryDto) {
    return this.adminService.getFeedbacks(query);
  }

  /** 回复意见反馈 */
  @Post('feedbacks/:id/reply')
  replyFeedback(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplyFeedbackDto,
    @Ip() ip: string,
  ) {
    return this.adminService.replyFeedback(id, dto, user.id, ip);
  }

  /** 操作日志列表 */
  @Get('logs')
  getLogs(@Query() query: AdminListQueryDto) {
    return this.adminService.getLogs(query);
  }
}
