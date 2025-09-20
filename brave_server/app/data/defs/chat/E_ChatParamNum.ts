
/**
 * 聊天数值类型
 */
export const enum E_ChatParamNum {
    /**未定义 */
    None,
    /**内容id */
    ContentId,
    /**发送者类型 */
    SenderType,

    /**服务器id */
    ServerId,
    /**军团id */
    LegionId,
    /**角色id */
    PlayerId,

    /**世界boss排名 （从1开始） */
    WordBossRank,
    /**竞技场排名（从1开始） */
    ArenaRankIndex,

    /**玩家旧等级 */
    PlayerOldLevel,
    /**玩家新等级 */
    PlayerNewLevel,

    /**祝福ID */
    PrayId,
    /**祝福旧等级 */
    PrayOldLevel,
    /**祝福新等级 */
    PrayNewLevel,

    /**召唤类型 */
    LotterType,
    /**召唤次数 */
    LotterPlayTimes,

    /**枚举数量 */
    EnumCount
}