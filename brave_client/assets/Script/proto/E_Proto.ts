
/**
 * 协议枚举
 */
export const enum E_Proto {
    /**登陆 */
    Login,
    /**获取角色列表 */
    GetRoleList,
    /**创建角色 */
    CreateRole,
    /**登陆游戏 */
    LoginGame,

    /**重新载入 */
    ReLogin,
    /**刷新角色 */
    ReloadPlayer,

    /**挂机奖励-获取 */
    GetHangUpReward,
    /**挂机奖励-更新 */
    UpdateHangUpReward,
    /**挂机关卡 */
    HangupStage,
    /**主线关卡 */
    MainStage,

    /**装备-穿戴 */
    EquipWear,
    /**装备-卸下 */
    EquipRemove,
    /**装备-重铸 */
    EquipReforge,
    /**装备-洗练 */
    EquipRecast,
    /**装备-强化 */
    EquipStrengthen,
    /**装备-萃取 */
    EquipExtract,
    /**装备-分解 */
    EquipSmelt,
    /**装备-转化 */
    EquipChange,
    /**装备-升级 */
    EquipLevelup,
    /**装备-设置排序id */
    EquipSetSortedID,


    /**道具-使用 */
    ItemUse,

    /**战斗-请求战报 */
    BattleReport,
    /**拉取战斗数据 */
    BattlePullRecord,
    /**设置战斗速度 */
    BattleSpeed,
    /**快速战斗 */
    BattleQuickFight,
    /**战斗-校验 */
    BattleVerify,
    /**战斗-战斗记录 */
    BattleRecord,

    /**随机事件-更新 */
    RandomEventUpdate,
    /**随机事件-刷新 */
    RandomEventRefresh,
    /**随机事件-激活 */
    RandomEventActive,
    /**随机事件-玩游戏 */
    RandomEventPlayGame,
    /**随机事件-接任务 */
    RandomEventRecvMission,
    /**随机事件-拒绝任务 */
    RandomEventRejectMission,


    /**抽卡 */
    LotteryPlay,
    /**抽卡更新 */
    LotteryUpdate,
    /**训练 */
    Train,
    /**共鸣 */
    Resonate,


    /**宠物-背包扩容 */
    PetBagExtend,
    /**宠物-升级 */
    PetLevelUp,
    /**宠物-进阶 */
    PetEvolution,
    /**宠物-觉醒 */
    PetWake,
    /**宠物-分解 */
    PetDecompose,
    /**宠物-批量分解 */
    PetBatchDecompose,
    /**宠物-上阵 */
    PetOnPos,
    /**宠物-下阵 */
    PetOffPos,
    /**宠物-加锁解锁 */
    PetLock,

    /**祝福升级 */
    PrayLevelup,

    /**试练塔-更新信息 */
    TrialTowerUpdate,
    /**试练塔-更新buff */
    TrialTowerRefreshBuff,
    /**试练塔-领取每日奖励 */
    TrialTowerGetDailyReward,
    /**试练塔-排行榜信息 */
    TrialTowerRank,

    /**邮件-设置已读取 */
    MailRead,
    /**邮件-领取奖励 */
    MailGetReward,
    /**邮件-一键领取奖励 */
    MailGetRewardOneKey,
    /**邮件-一键删除 */
    MailDelOneKey,
    /**邮件-非excel的配置信息 */
    MailConfig,
    /**邮件-更新 */
    MailUpdate,

    /**设置-更名 */
    SettingSetName,
    /**设置-更换头像 */
    SettingSetHeadIcon,
    /**设置-使用兑换码 */
    SettingUseExchangeCode,


    /**世界boss-更新自己的排行榜信息 */
    WorldBossUpdateInfo,
    /**世界boss-排行榜信息 */
    WorldBossRank,
    /**世界boss-创建邮件 */
    WorldBossCreaeMail,

    /**任务-更新 */
    MissionUpdate,
    /**任务-更新开启的活动id */
    MissionCheckActivity,
    /**任务-领取奖励 */
    MissionGetReward,
    /**任务-领取新兵试炼全部完成奖励 */
    TrialMissionGetReward,

    /**福利-签到 */
    WelfareSignIn,

    /**天赋-重置 */
    TalentReset,
    /**天赋-激活 */
    TalentActivate,
    /**天赋-升级 */
    TalentLevelUp,

    /**商店-更新信息 */
    ShopUpdate,
    /**商店-刷新 */
    ShopRefresh,
    /**商店-购买 */
    ShopBuy,

    /**图鉴-领取奖励 */
    HandBookGetReward,
    /**活动更新 */
    ActivityUpdate,

    /**竞技场-更新 */
    ArenaDailyUpdate,
    /**竞技场-创建邮件 */
    ArenaCreateMail,
    /**竞技场-宠物上阵 */
    ArenaPetOn,
    /**竞技场-宠物下阵 */
    ArenaPetOff,
    /**竞技场-获取历史记录详情 */
    ArenaGetHistory,
    /**竞技场-刷新对手 */
    ArenaRefreshEnemy,
    /**竞技场-购买挑战卷轴 */
    ArenaBuyReel,
    /**竞技场-获取排行榜 */
    ArenaRank,

    /**通用排行榜 */
    ComRank,
    /**客户端主动存储的信息 */
    ClientInfo,
    /**角色简易信息 */
    PlayerSnapshot,

    /**聊天-发言 */
    ChatSend,
    /**聊天-历史记录 */
    ChatHistroy,

    /**观看广告 */
    WatachAD,
    /**取服务器时间 */
    GetServerTime,

    /**测试 */
    OtherTest,
    /**GM命令 */
    GMCMD,

    /**枚举数量 */
    EnumCount
}
