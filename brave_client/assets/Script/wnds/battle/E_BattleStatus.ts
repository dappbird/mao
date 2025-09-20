
/**
 * 战斗状态
 */
export const enum E_BattleStatus {
    /**请求战报 */
    ReqReport,
    /**载入资源 */
    LoadRes,
    /**靠近中 */
    MoveToFight,
    /**战斗中 */
    Fighting,
    /**战报验证 */
    Verify,
    /**枚举数量 */
    EnumCount
}