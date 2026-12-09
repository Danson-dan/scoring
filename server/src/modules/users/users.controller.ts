/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 用户接口，提供个人资料、首页统计与当前房间查询
 */
import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** 获取个人资料 */
  @Get('profile')
  getProfile(@CurrentUser() user: AuthUser) {
    return this.usersService.getProfile(user.id);
  }

  /** 更新个人资料 */
  @Put('profile')
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  /** 首页统计 */
  @Get('stats')
  getStats(@CurrentUser() user: AuthUser) {
    return this.usersService.getStats(user.id);
  }

  /** 当前所在房间 */
  @Get('active-room')
  getActiveRoom(@CurrentUser() user: AuthUser) {
    return this.usersService.getActiveRoom(user.id);
  }
}
