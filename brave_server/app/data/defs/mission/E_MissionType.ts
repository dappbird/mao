/**
 * 任务类型
 */
export const enum E_MissionType {
    None,
    /**成就 */
    Achievement,
    /**每日 */
    Daily,
    /**每周 */
    Weekly,
    /**每月 */
    Monthly,
    /**活动 */
    Activity,
    /**随机事件的，接收到新任务再清理 */
    RandomEvent,
    
    /**枚举数量 */
    EnumCount
}