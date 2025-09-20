
/**活动-开放时间类型 */
export const enum E_ActivityTimeType {
    /**无 */
    None,

    /**开服时间 */
    ServerOpenTime,
    /**指定服务器活动时间（时间戳） */
    ActionTime,
    /**角色创建时间（开启天数，持续时间） */
    PlayerCreateTime,
    /**指定条件开启（last_min）*/
    SpecifyConditions,
    /**特殊时间开启（周1-周天） */
    SpecialTime,

    /**枚举数量 */
    EnumCount
}