/**
 * 物品使用类型
 */
export const enum E_ItemUseType {
    /**未知的 */
    Unknown,
    /**消耗品 */
    Consume,
    /**随机宝箱 */
    RandomBox,
    /**选择宝箱 */
    SelectBox,
    /**挂机关卡资源 */
    Chapter,
    /**掉落 跟2的区别只是n对1和1对1*/
    DropId,

    /**枚举数量 */
    EnumCount,
}
