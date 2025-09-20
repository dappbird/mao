

/**
 * 功能解锁类型
 */
export const enum E_FunctionUnLockType {
    /**头 */
    None,
    /**角色等级 */
    PlayerLevel,
    /**vip等级 */
    VipLevel,
    /**主线关卡id */
    StageIndex,
    /**权限卡 */
    Authority,
    /**祝福技能 */
    PraySkillLevel,
    /**爬塔关卡 */
    TowerStage,
    /**暂未开启 */
    Lock = 99,
    /**枚举数量 */
    EnumCount
}
