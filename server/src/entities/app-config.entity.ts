/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 应用配置实体，对应 app_configs 表。存储应用名称、使用说明、免责声明等文案。
 */
import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('app_configs')
export class AppConfig {
  /** 主键 */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '主键' })
  id: number;

  /** 配置键 */
  @Column({ name: 'config_key', length: 64, unique: true, comment: '配置键' })
  configKey: string;

  /** 配置值 */
  @Column({ name: 'config_value', type: 'text', comment: '配置值' })
  configValue: string;

  /** 配置说明 */
  @Column({ length: 128, default: '', comment: '配置说明' })
  remark: string;

  /** 更新时间 */
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', comment: '更新时间' })
  updatedAt: Date;
}
