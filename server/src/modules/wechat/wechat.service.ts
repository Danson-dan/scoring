/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 微信接口服务，负责登录凭证换取 openid、获取 access_token、生成小程序码
 */
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { CONFIG_KEYS } from '../../common/constants/config-keys';
import { AppConfigService } from '../app-config/app-config.service';

/** code2Session 返回结构 */
interface Code2SessionResult {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

/** access_token 返回结构 */
interface AccessTokenResult {
  access_token?: string;
  expires_in?: number;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
export class WechatService {
  private readonly logger = new Logger('微信接口');

  /** access_token 内存缓存 */
  private accessToken = '';
  /** access_token 过期时间戳（毫秒） */
  private accessTokenExpireAt = 0;
  /** 缓存 access_token 对应的 AppID */
  private accessTokenAppid = '';
  /** 缓存 access_token 对应的 AppSecret */
  private accessTokenSecret = '';

  constructor(
    private readonly configService: ConfigService,
    private readonly appConfigService: AppConfigService,
  ) {}

  /** 读取微信凭据：优先后台数据库配置，环境变量作为兜底 */
  private async resolveCredentials(): Promise<{ appid: string; secret: string }> {
    const [dbAppid, dbSecret] = await Promise.all([
      this.appConfigService.getValue(CONFIG_KEYS.WX_APPID),
      this.appConfigService.getValue(CONFIG_KEYS.WX_APP_SECRET),
    ]);
    const appid = dbAppid || this.configService.get<string>('wechat.appid') || '';
    const secret = dbSecret || this.configService.get<string>('wechat.secret') || '';
    if (!appid || !secret) {
      throw new BadRequestException('服务端未配置微信 AppID/AppSecret，请在管理后台「应用配置」中填写');
    }
    return { appid, secret };
  }

  /** 小程序登录：使用 code 换取 openid */
  async code2Session(code: string): Promise<{ openid: string; sessionKey: string }> {
    const { appid, secret } = await this.resolveCredentials();

    this.logger.log(`[微信登录] 调用 code2Session，code=${code.slice(0, 6)}***`);
    const response = await axios.get<Code2SessionResult>('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid,
        secret,
        js_code: code,
        grant_type: 'authorization_code',
      },
      timeout: 8000,
    });

    const data = response.data;
    if (data.errcode || !data.openid) {
      this.logger.error(`[微信登录] code2Session 失败：${data.errmsg ?? '未知错误'}（${data.errcode ?? -1}）`);
      throw new BadRequestException(`微信登录失败：${data.errmsg ?? '未知错误'}（${data.errcode ?? -1}）`);
    }

    this.logger.log('[微信登录] code2Session 成功，已获取 openid');
    return { openid: data.openid, sessionKey: data.session_key ?? '' };
  }

  /** 获取接口调用凭证 access_token（带内存缓存，凭据变更自动刷新） */
  async getAccessToken(): Promise<string> {
    const { appid, secret } = await this.resolveCredentials();
    const cacheMatched =
      this.accessToken &&
      this.accessTokenAppid === appid &&
      this.accessTokenSecret === secret &&
      Date.now() < this.accessTokenExpireAt;
    if (cacheMatched) {
      return this.accessToken;
    }

    this.logger.log('[微信接口] 请求 access_token');
    const response = await axios.get<AccessTokenResult>('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid,
        secret,
      },
      timeout: 8000,
    });

    const data = response.data;
    if (data.errcode || !data.access_token) {
      this.logger.error(`[微信接口] 获取 access_token 失败：${data.errmsg ?? '未知错误'}（${data.errcode ?? -1}）`);
      throw new BadRequestException(`获取微信 access_token 失败：${data.errmsg ?? '未知错误'}（${data.errcode ?? -1}）`);
    }

    this.accessToken = data.access_token;
    this.accessTokenAppid = appid;
    this.accessTokenSecret = secret;
    // 提前 5 分钟过期，避免边界失效
    this.accessTokenExpireAt = Date.now() + Math.max((data.expires_in ?? 7200) - 300, 60) * 1000;
    this.logger.log('[微信接口] access_token 获取成功');
    return this.accessToken;
  }

  /** 生成小程序码（scene 携带房间码），返回图片二进制数据 */
  async getUnlimitedQrCode(scene: string, page: string): Promise<Buffer> {
    const accessToken = await this.getAccessToken();
    this.logger.log(`[微信二维码] 开始生成小程序码 scene=${scene} page=${page}`);

    const response = await axios.post(
      `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
      {
        scene,
        page,
        check_path: false,
        env_version: 'release',
      },
      { responseType: 'arraybuffer', timeout: 10000 },
    );

    const contentType = String(response.headers['content-type'] ?? '');
    if (contentType.includes('application/json')) {
      const errorData = JSON.parse(Buffer.from(response.data).toString('utf8')) as {
        errcode?: number;
        errmsg?: string;
      };
      this.logger.error(`[微信二维码] 生成失败：${errorData.errmsg ?? '未知错误'}（${errorData.errcode ?? -1}）`);
      throw new BadRequestException(`二维码生成失败：${errorData.errmsg ?? '未知错误'}（${errorData.errcode ?? -1}）`);
    }

    const buffer = Buffer.from(response.data);
    this.logger.log(`[微信二维码] 生成成功 scene=${scene}，图片大小 ${buffer.length} 字节`);
    return buffer;
  }
}
