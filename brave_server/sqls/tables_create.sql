

#普通记录
CREATE TABLE IF NOT EXISTS `common_record`(
   `type`            INT UNSIGNED,                          #类型
   `id`              INT UNSIGNED,                          #id
   `jsonv`           JSON NOT NULL,                         #数据
   PRIMARY KEY ( `type`, `id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;


#战报
CREATE TABLE IF NOT EXISTS `battle`(
   `id`              INT UNSIGNED,                          #id
   `jsonv`           JSON NOT NULL,                         #数据
   PRIMARY KEY ( `id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;


#系统玩家
CREATE TABLE IF NOT EXISTS `system_player`(
   `id`              INT UNSIGNED,                          #id
   `jsonv`           JSON NOT NULL,                         #数据
   PRIMARY KEY ( `id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;


#邮件
CREATE TABLE IF NOT EXISTS `mail`(
   `id`              INT UNSIGNED,                          #id
   `jsonv`           JSON NOT NULL,                         #数据
   PRIMARY KEY ( `id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;


#玩家快照表
CREATE TABLE IF NOT EXISTS `player_snapshot`(
   `id`              INT UNSIGNED,                          #角色id
   `jsonv`           JSON NOT NULL,                         #数据
   PRIMARY KEY ( `id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;


#玩家表
CREATE TABLE IF NOT EXISTS `player`(
   `id`              INT UNSIGNED,                          #角色id
   `jsonv`           JSON NOT NULL,                         #数据
   PRIMARY KEY ( `id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;



#角色表
CREATE TABLE IF NOT EXISTS `role`(
   `player_id`       INT UNSIGNED,                          #角色id
   `user_id`         INT UNSIGNED,                          #玩家id
   `server_id`       INT UNSIGNED,                          #服务器id
   `nick_name`       VARCHAR(16) NOT NULL,                  #昵称
    UNIQUE KEY(`server_id`, `nick_name`),
   PRIMARY KEY ( `player_id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;


#用户表
CREATE TABLE IF NOT EXISTS `user`(
   `user_id`         INT UNSIGNED,                          #玩家id
   `account`         VARCHAR(128) NOT NULL UNIQUE,          #账号
   `password`        VARCHAR(16) NOT NULL,                  #密码
   `channel`         VARCHAR(16) NOT NULL,                  #渠道标志
   UNIQUE KEY(`account`, `channel`),
   PRIMARY KEY ( `user_id` )
)ENGINE=InnoDB DEFAULT CHARSET=utf8;
