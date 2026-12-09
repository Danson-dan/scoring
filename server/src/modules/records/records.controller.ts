/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局记录接口，提供列表、详情、删除（个人隐藏）与房主全局删除
 */
import { Controller, Delete, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { RecordListQueryDto } from './dto/records.dto';
import { RecordsService } from './records.service';

@Controller('records')
export class RecordsController {
  constructor(private readonly recordsService: RecordsService) {}

  /** 我的对局记录列表 */
  @Get()
  getMyRecords(@CurrentUser() user: AuthUser, @Query() query: RecordListQueryDto) {
    return this.recordsService.getMyRecords(user.id, query.page ?? 1, query.pageSize ?? 20);
  }

  /** 对局记录详情 */
  @Get(':id')
  getRecordDetail(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.recordsService.getRecordDetail(id, user.id);
  }

  /** 删除对局记录（仅个人隐藏） */
  @Delete(':id')
  hideRecord(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.recordsService.hideRecord(id, user.id);
  }

  /** 全局删除对局记录（仅房主） */
  @Delete(':id/all')
  deleteRecordGlobally(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.recordsService.deleteRecordGlobally(id, user.id);
  }
}
