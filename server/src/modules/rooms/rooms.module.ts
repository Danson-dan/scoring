/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间模块，聚合房间、局、计分流水相关实体与微信二维码能力
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameRecordDetail } from '../../entities/game-record-detail.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { RoomMember } from '../../entities/room-member.entity';
import { Room } from '../../entities/room.entity';
import { RoundMember } from '../../entities/round-member.entity';
import { Round } from '../../entities/round.entity';
import { ScoreLog } from '../../entities/score-log.entity';
import { User } from '../../entities/user.entity';
import { WechatModule } from '../wechat/wechat.module';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Room,
      RoomMember,
      Round,
      RoundMember,
      ScoreLog,
      GameRecord,
      GameRecordDetail,
      User,
    ]),
    WechatModule,
  ],
  controllers: [RoomsController],
  providers: [RoomsService],
})
export class RoomsModule {}
