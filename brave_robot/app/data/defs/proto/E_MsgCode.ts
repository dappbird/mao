
/**
 * 常见返回的code类型
 */
export const enum E_MsgCode {
    Success = 0,
    /**数据库错误 */
    SqlError = -200,
    /**redis错误 */
    RedisError,
    /**rpc调用错误 */
    RpcErrpr,
    /**未登陆 */
    UnLogin,
    /**参数不合法 */
    ParamError,
    /**存储失败或繁忙 */
    SaveTimeoutOrError,
    /**道具不足 */
    ItemNotEnough,
    /**功能未开启 */
    FuctionLocked,
    /**活动未开启 */
    ActiveUnOpen,
    /**等级未达到 */
    PlayerLevelUnFit,
    /**等级未达到 */
    PlayerVipLevelUnFit,

    /**玩家数据未找到 */
    PlayerNotFind,
    /**装备未找到 */
    EquipNotFind,

    /**装备配置未找到 */
    EquipConfigNotFind,
    /**装备等级配置未找到 */
    EquipLevelConfigNotFind,
    /**装备等级配置未找到 */
    EquipStrengthConfigNotFind,
    /**装备转化配置未找到 */
    EquipChangeConfigNotFind,
    /**装备升级配置未找到 */
    EquipUpgradeConfigNotFind,

    /**物品配置未找到 */
    ItemConfigNotFind,
    /**物品使用方式服务端未实现 */
    ItemUseTypeNotFind,
    /**物品使用数量错误 */
    ItemUseNumError,

    /**掉落配置未找到 */
    DropConfigNotFind,
    /**掉落可选配置未找到 */
    DropChooseConfigNotFind,
    /**主线配置表未找到 */
    StageConfigNotFind,
    /**怪物配置表未找到 */
    MonsterConfigNotFind,
    /**抽奖基础信息未找到 */
    LotteryBaseConfigNotFind,
    /**抽奖掉落信息未找到 */
    LotteryDropConfigNotFind,
    /**抽奖-达到最大次数 */
    LotteryTimesNotEnough,

    /**宠物信息未找到 */
    PetNotFind,
    /**宠物配置信息未找到 */
    PetConfigNotFind,
    /**宠物等级配置信息未找到 */
    PetLevelConfigNotFind,
    /**宠物进阶配置信息未找到 */
    PetEvolutionConfigNotFind,
    /**宠物觉醒配置信息未找到 */
    PetAwakeConfigNotFind,

    /**背包已满 */
    BagFull,
    /**找不到邮件 */
    MailNotFind,
    /**邮件奖励已领取过 */
    MailRewardGetted,
    /**邮件无奖励 */
    MailDoNotHaveReward,
    /**邮件已过期 */
    MailTimeout,

    /**任务配置未找到 */
    MissionConfigNotFind,
    /**任务未开启 */
    MissionNotOpen,
    /**任务未完成 */
    MissionNotComplete,

    /**天赋配置未找到 */
    TalentConfigNotFind,

    /**商城配置未找到 */
    ShopConfigNotFind,
    /**商城商品配置未找到 */
    ShopGoodConfigNotFind,
    /**商城不存在*/
    ShopNotExist,
    /**商城不销售商品*/
    ShopNotSellGood,
    /**商城销售商品次数限制*/
    ShopSellTimesLimit,
    /**固定商城不可刷新*/
    ShopFixedCanNotRefresh,
    /**购买次数错误*/
    ShopBuyTimesError,
    /**达到最大刷新上限*/
    ShopRefreshMax,

    /**图鉴-配置未找到 */
    HandBookConfigNotFound,
    /**图鉴-未获得 */
    HandBookUndo,
    /**图鉴-已领取 */
    HandBookDone,


    /**设置头像配置未找到 */
    SettingHeadIconConfigNotFound,

    /**新兵试炼-配置未找到 */
    MissionTrialConfigNotFind,
    /**新兵试炼-完成奖励已领取 */
    MissionTrialDoneRewardGetted,


    /**找不到战斗 */
    BattleNotFound,
    /**找不到战斗记录 */
    BattleRecordNotFound,
    /**战斗速度异常 */
    BattleSpeedError,
    /**战斗可设置速度异常 */
    BattleSpeedTypeError,
    /**战斗-不能设置他人的战斗数据 */
    BattleNotBelongYou,
    /**战斗验证失败 */
    BattleVerifyError,


    /**竞技场-刷新对手cd中 */
    ArenaRefreshCD,
    /**竞技场-卷轴已到最大购买数量 */
    ArenaReelBuyMaxLimit,
    /**竞技场-战斗记录保存失败 */
    ArenaBattleRecordSaveFaild,
    /**竞技场-对手不在挑战列表 */
    ArenaEnemyNotInList,

    /**随机事件-商店未开启 */
    RandomEventShopUnOpen,
    /**随机事件-手速过快 */
    RandomEventGameCanNotSoFast,
    /**随机事件-未找到 */
    RandomEventNotFound,
    /**随机事件-未激活 */
    RandomEventNotActive,
    /**随机事件-随机任务已接受过 */
    RandomEventMissionRecved,

    /**发言太快 */
    ChatSendTooQuick,
    /**找不到聊天频道 */
    ChatChannelNotFound,
}