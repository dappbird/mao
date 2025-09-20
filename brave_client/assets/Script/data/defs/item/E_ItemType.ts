/**
 * 物品类型
 */
export const enum E_ItemType {
    /**未知 */
    Unknown,
    /**资源点 */
    Resouce,
    /**消耗品 */
    Consume,
    /**装备 */
    Equip,
    /**符文 */
    Rune,
    /**魔纹 */
    MagicCrystal,
    /**宠物 */
    Pet,
    /**怪物 */
    Monster,
    
    /**枚举数量 */
    EnumCount,

    /**掉落集合 */
    DropSet = 99
}