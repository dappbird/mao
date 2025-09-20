

/**数值类型 */
export const enum E_DPType {
    /**累加 */
    Sum,
    /**最大值 */
    Max,
    /**最小值 */
    Min,
    /**与 (默认0)*/
    And,
    /**或 （默认0）*/
    Or,
    /**布尔，一个为true 1 就返回1 */
    True,
    /**布尔，一个为false 0 就返回0 */
    False,
    /**直接设置为指定值 */
    DirectSet,
}