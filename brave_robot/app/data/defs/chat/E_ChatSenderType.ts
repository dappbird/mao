
/**
 * 获取信息类型
 */
export const enum E_ChatSenderType {
    /**未定义 */
    None,
    /**角色 */
    Player,
    /**系统 */
    System,
    /**军团 */
    Legion,

    /**世界boss排行榜 */
    WorldBossRank,
    /**竞技场排行榜 */
    ArenaRank,

    /**玩家-等级提升 */
    PlayerLevelUp,
    /**玩家-祝福（专精）等级提升 */
    PlayerPrayLevelUp,
    /**玩家-召唤 */
    PlayerLottery,
}