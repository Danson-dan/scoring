-- =============================================================
-- @Author: Danson zheng
-- @Date: 2026-12-09
-- @Description: 计分助手数据库结构脚本（MySQL 8.0+）
--               包含用户、房间、局、计分流水、对局记录、后台管理等全部业务表。
--               执行方式：mysql -u root -p < schema.sql
-- =============================================================

CREATE DATABASE IF NOT EXISTS `scoring` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `scoring`;

-- -------------------------------------------------------------
-- 微信用户表
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户 ID',
  `openid` VARCHAR(64) NOT NULL COMMENT '微信 openid',
  `nickname` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '昵称',
  `avatar` VARCHAR(512) NOT NULL DEFAULT '' COMMENT '头像地址',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1 正常，0 禁用',
  `device_brand` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '手机品牌',
  `device_model` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '手机型号',
  `device_platform` VARCHAR(16) NOT NULL DEFAULT '' COMMENT '客户端平台：ios/android/devtools',
  `os_version` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '操作系统版本',
  `wx_version` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '微信版本',
  `sdk_version` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '基础库版本',
  `device_id` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '客户端生成的设备标识',
  `screen_info` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '屏幕尺寸，如 390x844',
  `network_type` VARCHAR(16) NOT NULL DEFAULT '' COMMENT '网络类型',
  `language` VARCHAR(16) NOT NULL DEFAULT '' COMMENT '系统语言',
  `last_login_ip` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最近登录 IP',
  `last_ip_region` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '最近登录 IP 归属地',
  `last_login_at` DATETIME NULL COMMENT '最近登录时间',
  `login_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '登录次数',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_openid` (`openid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='微信用户表';

-- -------------------------------------------------------------
-- 房间表（长期存续，可包含多局）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `rooms` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '房间 ID',
  `room_code` CHAR(6) NOT NULL COMMENT '6 位数字房间码',
  `owner_id` INT UNSIGNED NOT NULL COMMENT '房主用户 ID',
  `name` VARCHAR(64) NOT NULL DEFAULT '计分房间' COMMENT '房间名称',
  `status` VARCHAR(16) NOT NULL DEFAULT 'WAITING' COMMENT '状态：WAITING 待开局，PLAYING 进行中，CLOSED 已结束',
  `current_round_no` INT NOT NULL DEFAULT 0 COMMENT '当前局序号',
  `closed_at` DATETIME NULL COMMENT '房间结束时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_rooms_code` (`room_code`),
  KEY `idx_rooms_owner` (`owner_id`),
  KEY `idx_rooms_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='房间表';

-- -------------------------------------------------------------
-- 房间成员表
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `room_members` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `room_id` INT UNSIGNED NOT NULL COMMENT '房间 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `room_total` INT NOT NULL DEFAULT 0 COMMENT '房间累计分',
  `status` VARCHAR(16) NOT NULL DEFAULT 'IN' COMMENT '状态：IN 在房，LEFT 已结算离开',
  `joined_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '加入时间',
  `settled_at` DATETIME NULL COMMENT '结算离开时间',
  `settle_score` INT NULL COMMENT '离开时的结算分快照',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_room_members_room_user` (`room_id`, `user_id`),
  KEY `idx_room_members_user` (`user_id`),
  KEY `idx_room_members_room_status` (`room_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='房间成员表';

-- -------------------------------------------------------------
-- 局表（房间内每开一局生成一条）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `rounds` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '局 ID',
  `room_id` INT UNSIGNED NOT NULL COMMENT '房间 ID',
  `round_no` INT NOT NULL COMMENT '局序号（房间内从 1 递增）',
  `status` VARCHAR(16) NOT NULL DEFAULT 'PLAYING' COMMENT '状态：PLAYING 进行中，ARCHIVED 已归档',
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '开始时间',
  `ended_at` DATETIME NULL COMMENT '结束时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_rounds_room_no` (`room_id`, `round_no`),
  KEY `idx_rounds_room_status` (`room_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='局表';

-- -------------------------------------------------------------
-- 局成员表（记录每局参与成员与局内分数）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `round_members` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `round_id` INT UNSIGNED NOT NULL COMMENT '局 ID',
  `room_id` INT UNSIGNED NOT NULL COMMENT '房间 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `round_score` INT NOT NULL DEFAULT 0 COMMENT '本局分数',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_round_members_round_user` (`round_id`, `user_id`),
  KEY `idx_round_members_room` (`room_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='局成员表';

-- -------------------------------------------------------------
-- 计分流水表（每次加减分一条，撤销为软撤销）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `score_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '流水 ID',
  `room_id` INT UNSIGNED NOT NULL COMMENT '房间 ID',
  `round_id` INT UNSIGNED NOT NULL COMMENT '局 ID',
  `operator_id` INT UNSIGNED NOT NULL COMMENT '操作人用户 ID',
  `target_id` INT UNSIGNED NOT NULL COMMENT '目标用户 ID',
  `delta` INT NOT NULL COMMENT '分值变化（正数加分，负数减分）',
  `remark` VARCHAR(128) NOT NULL DEFAULT '' COMMENT '备注',
  `revoked_at` DATETIME NULL COMMENT '撤销时间',
  `revoked_by` INT UNSIGNED NULL COMMENT '撤销人用户 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_score_logs_round` (`round_id`),
  KEY `idx_score_logs_room` (`room_id`),
  KEY `idx_score_logs_target` (`target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='计分流水表';

-- -------------------------------------------------------------
-- 对局记录表（每局结束归档一条）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `game_records` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '记录 ID',
  `room_id` INT UNSIGNED NOT NULL COMMENT '房间 ID',
  `round_id` INT UNSIGNED NOT NULL COMMENT '局 ID',
  `owner_id` INT UNSIGNED NOT NULL COMMENT '房主用户 ID',
  `room_code` CHAR(6) NOT NULL COMMENT '房间码快照',
  `room_name` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '房间名称快照',
  `member_count` INT NOT NULL DEFAULT 0 COMMENT '参与人数快照',
  `started_at` DATETIME NOT NULL COMMENT '本局开始时间',
  `ended_at` DATETIME NOT NULL COMMENT '本局结束时间',
  `deleted_at` DATETIME NULL COMMENT '全局删除时间（房主或管理员操作）',
  `deleted_by` INT UNSIGNED NULL COMMENT '全局删除操作人 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_game_records_round` (`round_id`),
  KEY `idx_game_records_room` (`room_id`),
  KEY `idx_game_records_owner` (`owner_id`),
  KEY `idx_game_records_deleted` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='对局记录表';

-- -------------------------------------------------------------
-- 对局明细表（每条记录中每位参与人一条）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `game_record_details` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `record_id` INT UNSIGNED NOT NULL COMMENT '对局记录 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `nickname` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '昵称快照',
  `avatar` VARCHAR(512) NOT NULL DEFAULT '' COMMENT '头像快照',
  `score` INT NOT NULL DEFAULT 0 COMMENT '本局最终分数',
  `result` TINYINT NOT NULL DEFAULT 0 COMMENT '结果：1 胜，0 平，-1 负',
  `hidden_at` DATETIME NULL COMMENT '用户个人隐藏时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_record_details_record_user` (`record_id`, `user_id`),
  KEY `idx_record_details_user` (`user_id`),
  KEY `idx_record_details_hidden` (`hidden_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='对局明细表';

-- -------------------------------------------------------------
-- 后台管理员表
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '管理员 ID',
  `username` VARCHAR(32) NOT NULL COMMENT '登录账号',
  `password_hash` VARCHAR(100) NOT NULL COMMENT '密码哈希（bcrypt）',
  `nickname` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '管理员昵称',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1 正常，0 禁用',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='后台管理员表';

-- -------------------------------------------------------------
-- 后台操作日志表
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '日志 ID',
  `admin_id` INT UNSIGNED NOT NULL COMMENT '管理员 ID',
  `action` VARCHAR(64) NOT NULL COMMENT '操作类型',
  `detail` VARCHAR(512) NOT NULL DEFAULT '' COMMENT '操作详情',
  `ip` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '操作 IP',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
  PRIMARY KEY (`id`),
  KEY `idx_admin_logs_admin` (`admin_id`),
  KEY `idx_admin_logs_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='后台操作日志表';

-- -------------------------------------------------------------
-- 应用配置表（应用名称、使用说明、免责声明等）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `app_configs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `config_key` VARCHAR(64) NOT NULL COMMENT '配置键',
  `config_value` TEXT NOT NULL COMMENT '配置值',
  `remark` VARCHAR(128) NOT NULL DEFAULT '' COMMENT '配置说明',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_app_configs_key` (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='应用配置表';

-- -------------------------------------------------------------
-- 意见反馈表（用户提交意见建议，管理员回复后用户可见）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `feedbacks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '反馈 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '提交用户 ID',
  `content` VARCHAR(1000) NOT NULL COMMENT '意见内容',
  `status` VARCHAR(16) NOT NULL DEFAULT 'PENDING' COMMENT '状态：PENDING 待处理，REPLIED 已回复',
  `reply` VARCHAR(1000) NOT NULL DEFAULT '' COMMENT '管理员回复',
  `replied_by` INT UNSIGNED NULL COMMENT '回复管理员 ID',
  `replied_at` DATETIME NULL COMMENT '回复时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '提交时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_feedbacks_user` (`user_id`),
  KEY `idx_feedbacks_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='意见反馈表';
