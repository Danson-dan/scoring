/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局记录模块
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameRecordDetail } from '../../entities/game-record-detail.entity';
import { GameRecord } from '../../entities/game-record.entity';
import { ScoreLog } from '../../entities/score-log.entity';
import { User } from '../../entities/user.entity';
import { RecordsController } from './records.controller';
import { RecordsService } from './records.service';

@Module({
  imports: [TypeOrmModule.forFeature([GameRecord, GameRecordDetail, ScoreLog, User])],
  controllers: [RecordsController],
  providers: [RecordsService],
})
export class RecordsModule {}
