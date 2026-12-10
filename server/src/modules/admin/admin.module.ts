/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台管理模块，聚合管理员、用户、房间、记录、配置与日志能力
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminLog } from '../../entities/admin-log.entity';
import { AdminUser } from '../../entities/admin-user.entity';
import { AppConfig } from '../../entities/app-config.entity';
import { Feedback } from '../../entities/feedback.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { RoomMember } from '../../entities/room-member.entity';
import { Room } from '../../entities/room.entity';
import { Round } from '../../entities/round.entity';
import { User } from '../../entities/user.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([AdminUser, AdminLog, User, Room, RoomMember, AppConfig, GameRecord, Round, Feedback]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
