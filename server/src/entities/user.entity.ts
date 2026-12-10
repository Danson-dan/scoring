/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 微信用户实体，对应 users 表
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  /** 用户 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '用户 ID' })
  id: number;

  /** 微信 openid，登录唯一标识 */
  @Column({ length: 64, unique: true, comment: '微信 openid' })
  openid: string;

  /** 昵称 */
  @Column({ length: 64, default: '', comment: '昵称' })
  nickname: string;

  /** 头像地址 */
  @Column({ length: 512, default: '', comment: '头像地址' })
  avatar: string;

  /** 状态：1 正常，0 禁用 */
  @Column({ type: 'tinyint', default: 1, comment: '状态：1 正常，0 禁用' })
  status: number;

  /** 手机品牌 */
  @Column({ name: 'device_brand', length: 32, default: '', comment: '手机品牌' })
  deviceBrand: string;

  /** 手机型号 */
  @Column({ name: 'device_model', length: 64, default: '', comment: '手机型号' })
  deviceModel: string;

  /** 客户端平台：ios/android/devtools */
  @Column({ name: 'device_platform', length: 16, default: '', comment: '客户端平台：ios/android/devtools' })
  devicePlatform: string;

  /** 操作系统版本 */
  @Column({ name: 'os_version', length: 32, default: '', comment: '操作系统版本' })
  osVersion: string;

  /** 微信版本 */
  @Column({ name: 'wx_version', length: 32, default: '', comment: '微信版本' })
  wxVersion: string;

  /** 基础库版本 */
  @Column({ name: 'sdk_version', length: 32, default: '', comment: '基础库版本' })
  sdkVersion: string;

  /** 客户端生成的设备标识（非硬件唯一标识） */
  @Column({ name: 'device_id', length: 64, default: '', comment: '客户端生成的设备标识' })
  deviceId: string;

  /** 屏幕尺寸，如 390x844 */
  @Column({ name: 'screen_info', length: 32, default: '', comment: '屏幕尺寸，如 390x844' })
  screenInfo: string;

  /** 网络类型 */
  @Column({ name: 'network_type', length: 16, default: '', comment: '网络类型' })
  networkType: string;

  /** 系统语言 */
  @Column({ length: 16, default: '', comment: '系统语言' })
  language: string;

  /** 最近登录 IP */
  @Column({ name: 'last_login_ip', length: 64, default: '', comment: '最近登录 IP' })
  lastLoginIp: string;

  /** 最近登录 IP 归属地 */
  @Column({ name: 'last_ip_region', length: 64, default: '', comment: '最近登录 IP 归属地' })
  lastIpRegion: string;

  /** 最近登录时间 */
  @Column({ name: 'last_login_at', type: 'datetime', nullable: true, comment: '最近登录时间' })
  lastLoginAt: Date | null;

  /** 登录次数 */
  @Column({ name: 'login_count', type: 'int', unsigned: true, default: 0, comment: '登录次数' })
  loginCount: number;

  /** 创建时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '创建时间' })
  createdAt: Date;

  /** 更新时间 */
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', comment: '更新时间' })
  updatedAt: Date;
}
