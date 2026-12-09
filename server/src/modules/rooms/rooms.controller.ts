/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间接口，提供建房、加入、详情、流水、二维码、开局、计分与结算等能力
 */
import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CreateRoomDto, JoinRoomDto, RevokeScoreDto, ScoreDto } from './dto/rooms.dto';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  /** 创建房间 */
  @Post()
  createRoom(@CurrentUser() user: AuthUser, @Body() dto: CreateRoomDto) {
    return this.roomsService.createRoom(user.id, dto);
  }

  /** 通过房间码加入房间 */
  @Post('join')
  joinRoom(@CurrentUser() user: AuthUser, @Body() dto: JoinRoomDto) {
    return this.roomsService.joinRoom(user.id, dto);
  }

  /** 房间码预览（须在 :id 路由之前声明） */
  @Get('code/:code')
  previewRoom(@CurrentUser() user: AuthUser, @Param('code') code: string) {
    return this.roomsService.previewRoom(code, user.id);
  }

  /** 房间详情 */
  @Get(':id')
  getRoomDetail(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.roomsService.getRoomDetail(id, user.id);
  }

  /** 计分流水 */
  @Get(':id/logs')
  getRoomLogs(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Query('roundId') roundId?: string,
  ) {
    const parsedRoundId = roundId ? Number(roundId) : undefined;
    return this.roomsService.getRoomLogs(id, user.id, parsedRoundId);
  }

  /** 房间小程序码 */
  @Get(':id/qrcode')
  getRoomQrCode(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.roomsService.getRoomQrCode(id, user.id);
  }

  /** 开始新一局 */
  @Post(':id/start-round')
  startRound(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.roomsService.startRound(id, user.id);
  }

  /** 加减分 */
  @Post(':id/score')
  addScore(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ScoreDto,
  ) {
    return this.roomsService.addScore(id, user.id, dto);
  }

  /** 撤销计分 */
  @Post(':id/revoke')
  revokeScore(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RevokeScoreDto,
  ) {
    return this.roomsService.revokeScore(id, user.id, dto.logId);
  }

  /** 结束本局 */
  @Post(':id/end-round')
  endRound(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.roomsService.endRound(id, user.id);
  }

  /** 结算离开房间 */
  @Post(':id/leave')
  leaveRoom(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.roomsService.leaveRoom(id, user.id);
  }

  /** 结束房间（房主） */
  @Post(':id/close')
  closeRoom(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.roomsService.closeRoom(id, user.id);
  }
}
