/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 初始化种子数据：默认管理员账号与小程序基础文案配置
 *               执行方式：npm run seed（需先执行 sql/schema.sql 并配置 .env）
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { AdminUser } from '../entities/admin-user.entity';
import { AppConfig } from '../entities/app-config.entity';
import { CONFIG_KEYS } from '../common/constants/config-keys';

dotenv.config();

/** 默认管理员账号（初始密码可通过 ADMIN_INIT_PASSWORD 覆盖） */
const DEFAULT_ADMIN = {
  username: 'admin',
  password: process.env.ADMIN_INIT_PASSWORD || 'admin123',
  nickname: '超级管理员',
};

/** 默认应用配置文案 */
const DEFAULT_CONFIGS = [
  {
    configKey: 'app_name',
    configValue: '计分助手',
    remark: '应用名称',
  },
  {
    configKey: 'usage_text',
    configValue: [
      '1. 创建房间后，把房间码或房间二维码分享给朋友，即可邀请加入房间；',
      '2. 房主点击「开始对局」后即可计分，点击成员头像可为其加分或减分；',
      '3. 每局结束由房主点击「结束本局」，系统自动归档一条对局记录；',
      '4. 成员离开房间需先结算，房主结束房间后全员自动结算；',
      '5. 首页可查看个人总场数、胜场、胜率与历史对局记录。',
    ].join('\n'),
    remark: '使用说明',
  },
  {
    configKey: CONFIG_KEYS.DISCLAIMER_TEXT,
    configValue:
      '本工具仅用于朋友聚会娱乐计分，不涉及任何金钱操作。程序内所有“转分”“加减分”等表述仅为计分操作描述，不直接操作任何个人资产、钱包。禁止将本工具用于任何违法行为，一经发现立即举报，请自觉遵守中华人民共和国法律法规。',
    remark: '免责声明',
  },
  {
    configKey: CONFIG_KEYS.WX_APPID,
    configValue: process.env.WX_APPID || '',
    remark: '小程序 AppID，可在管理后台修改',
  },
  {
    configKey: CONFIG_KEYS.WX_APP_SECRET,
    configValue: process.env.WX_SECRET || '',
    remark: '小程序 AppSecret，可在管理后台修改',
  },
];

/** 初始化种子数据 */
async function bootstrap(): Promise<void> {
  const dataSource = new DataSource({
    type: 'mysql',
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USERNAME ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_DATABASE ?? 'scoring',
    entities: [AdminUser, AppConfig],
    synchronize: false,
    timezone: '+08:00',
    charset: 'utf8mb4',
    // MySQL 8 默认 caching_sha2_password，容器内网连接允许获取服务端公钥
    extra: { allowPublicKeyRetrieval: true },
  });

  await dataSource.initialize();
  console.log('[种子数据] 数据库连接成功');

  const adminRepository = dataSource.getRepository(AdminUser);
  const configRepository = dataSource.getRepository(AppConfig);

  // 创建默认管理员（已存在则跳过，避免覆盖已修改的密码）
  const existingAdmin = await adminRepository.findOne({ where: { username: DEFAULT_ADMIN.username } });
  if (existingAdmin) {
    console.log(`[种子数据] 管理员 ${DEFAULT_ADMIN.username} 已存在，跳过创建`);
  } else {
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, 10);
    await adminRepository.save(
      adminRepository.create({
        username: DEFAULT_ADMIN.username,
        passwordHash,
        nickname: DEFAULT_ADMIN.nickname,
        status: 1,
      }),
    );
    console.log(`[种子数据] 管理员创建成功：${DEFAULT_ADMIN.username}（初始密码请查看 ADMIN_INIT_PASSWORD）`);
  }

  // 写入默认配置（已存在则保留现有值，避免覆盖后台修改）
  for (const item of DEFAULT_CONFIGS) {
    const existingConfig = await configRepository.findOne({ where: { configKey: item.configKey } });
    if (existingConfig) {
      console.log(`[种子数据] 配置 ${item.configKey} 已存在，跳过`);
      continue;
    }
    await configRepository.save(configRepository.create(item));
    console.log(`[种子数据] 配置 ${item.configKey} 写入成功`);
  }

  await dataSource.destroy();
  console.log('[种子数据] 初始化完成');
}

bootstrap().catch((error) => {
  console.error('[种子数据] 初始化失败：', error);
  process.exit(1);
});
