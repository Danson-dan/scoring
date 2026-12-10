/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 小程序登录服务，完成换取 openid、用户注册/更新、签发 JWT
 */
import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../entities/user.entity';
import { pickDefaultAvatar } from '../../common/constants/default-avatars';
import { LEGACY_DEFAULT_NICKNAME, pickDefaultNickname } from '../../common/constants/default-nicknames';
import { WechatService } from '../wechat/wechat.service';
import { LoginDeviceDto, LoginDto } from './dto/login.dto';
import { IpRegionService } from './ip-region.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger('小程序登录');

  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly wechatService: WechatService,
    private readonly jwtService: JwtService,
    private readonly ipRegionService: IpRegionService,
  ) {}

  /** 小程序登录：code 换 openid，新用户自动注册，返回 token 与用户信息 */
  async login(dto: LoginDto, ip: string) {
    const session = await this.wechatService.code2Session(dto.code);
    const realIp = String(ip || '').trim();
    const region = this.ipRegionService.lookup(realIp);
    let user = await this.userRepository.findOne({ where: { openid: session.openid } });

    if (!user) {
      user = await this.userRepository.save(
        this.userRepository.create({
          openid: session.openid,
          nickname: dto.nickname?.trim() || pickDefaultNickname(),
          // 新用户随机分配一个内置头像
          avatar: dto.avatar || pickDefaultAvatar(),
          ...this.buildDeviceFields(dto.device),
          lastLoginIp: realIp,
          lastIpRegion: region,
          lastLoginAt: new Date(),
          loginCount: 1,
        }),
      );
      this.logger.log(`[用户注册] 新用户创建成功 userId=${user.id} ip=${realIp || '未知'}`);
    } else {
      if (user.status !== 1) {
        throw new ForbiddenException('账号已被禁用，请联系管理员');
      }
      // 同步最新的昵称头像；历史空头像用户补发随机内置头像
      // 同步最新的昵称头像；历史默认昵称与空昵称自动换成随机文雅昵称
      if (dto.nickname) {
        user.nickname = dto.nickname.trim();
      } else if (!user.nickname || user.nickname === LEGACY_DEFAULT_NICKNAME) {
        user.nickname = pickDefaultNickname();
      }
      if (dto.avatar) {
        user.avatar = dto.avatar;
      } else if (!user.avatar) {
        user.avatar = pickDefaultAvatar();
      }

      // 每次登录刷新设备信息与最近登录信息
      const deviceFields = this.buildDeviceFields(dto.device);
      for (const [key, value] of Object.entries(deviceFields)) {
        if (value) {
          (user as unknown as Record<string, unknown>)[key] = value;
        }
      }
      if (realIp) {
        user.lastLoginIp = realIp;
        user.lastIpRegion = region;
      }
      user.lastLoginAt = new Date();
      user.loginCount = (user.loginCount ?? 0) + 1;
      await this.userRepository.save(user);
      this.logger.log(
        `[用户登录] 老用户登录成功 userId=${user.id} ip=${realIp || '未知'} 归属地=${region || '未知'}`,
      );
    }

    const token = this.jwtService.sign({ sub: user.id, type: 'user' });
    return { token, user: this.toSafeUser(user) };
  }

  /** 将客户端上报的设备信息转换为用户字段，空值不覆盖 */
  private buildDeviceFields(device?: LoginDeviceDto): Partial<User> {
    if (!device) {
      return {};
    }
    return {
      deviceBrand: device.brand || '',
      deviceModel: device.model || '',
      devicePlatform: device.platform || '',
      osVersion: device.osVersion || '',
      wxVersion: device.wxVersion || '',
      sdkVersion: device.sdkVersion || '',
      deviceId: device.deviceId || '',
      screenInfo: device.screen || '',
      networkType: device.networkType || '',
      language: device.language || '',
    };
  }

  /** 获取当前登录用户信息 */
  async me(userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    return this.toSafeUser(user);
  }

  /** 过滤敏感字段，仅返回前端需要的用户信息 */
  private toSafeUser(user: User) {
    return {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      createdAt: user.createdAt,
    };
  }
}
