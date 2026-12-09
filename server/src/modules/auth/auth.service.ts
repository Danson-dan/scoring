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
import { WechatService } from '../wechat/wechat.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger('小程序登录');

  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly wechatService: WechatService,
    private readonly jwtService: JwtService,
  ) {}

  /** 小程序登录：code 换 openid，新用户自动注册，返回 token 与用户信息 */
  async login(dto: LoginDto) {
    const session = await this.wechatService.code2Session(dto.code);
    let user = await this.userRepository.findOne({ where: { openid: session.openid } });

    if (!user) {
      user = await this.userRepository.save(
        this.userRepository.create({
          openid: session.openid,
          nickname: dto.nickname?.trim() || '微信用户',
          avatar: dto.avatar ?? '',
        }),
      );
      this.logger.log(`[用户注册] 新用户创建成功 userId=${user.id}`);
    } else {
      if (user.status !== 1) {
        throw new ForbiddenException('账号已被禁用，请联系管理员');
      }
      // 同步最新的昵称头像，便于后续展示
      if (dto.nickname || dto.avatar) {
        if (dto.nickname) {
          user.nickname = dto.nickname.trim();
        }
        if (dto.avatar) {
          user.avatar = dto.avatar;
        }
        await this.userRepository.save(user);
      }
      this.logger.log(`[用户登录] 老用户登录成功 userId=${user.id}`);
    }

    const token = this.jwtService.sign({ sub: user.id, type: 'user' });
    return { token, user: this.toSafeUser(user) };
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
