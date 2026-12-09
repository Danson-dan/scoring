/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 用户模块
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameRecordDetail } from '../../entities/game-record-detail.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { RoomMember } from '../../entities/room-member.entity';
import { Room } from '../../entities/room.entity';
import { User } from '../../entities/user.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Room, RoomMember, GameRecord, GameRecordDetail])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
