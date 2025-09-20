
/**
 * 随机事件-状态
 */
export const enum E_RandomEventStatus {
    /**等待开启 */
    Ready,
    /**起作用中 */
    Active,
    /**刷新中 */
    Refresh,
    /**不可刷新 */
    Lock
}