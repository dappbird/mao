

/**
 * 宠物设定
 */
export const enum E_PetGlobal {
    /**初始宠物背包格子 */
    BagCapacity = 1,
    /**每升1级可以开启背包格子 */
    BagLvCapacity,
    /**扩容消耗道具，钻石 */
    BagExtendCostItemID,
    /**宠物技能4解锁觉醒等级 */
    Skill4AwakeLevel,
    /**宠物技能5解锁觉醒等级 */
    Skill5AwakeLevel,

    Skip,

    /**宠物进化解锁id */
    EvolutionUnlockID,
    /**宠物觉醒解锁id */
    WakeUnlockID,
    
    /**宠物升级消耗道具1 */
    LevelUpCostItem1,
    /**宠物升级消耗道具2，基础经验道具 */
    LevelUpCostItem2,
    /**宠物升级消耗道具3，高级经验道具 */
    LevelUpCostItem3,
    /**宠物进阶消耗道具1 */
    EvolutionCostItem1,
    /**宠物进阶消耗道具2 */
    EvolutionCostItem2,
    /**宠物进阶消耗道具3 */
    EvolutionCostItem3,
    /**宠物附加到角色属性比例(万分比) */
    MathRate,
}