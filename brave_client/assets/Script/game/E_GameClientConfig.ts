
/**游戏配置数据 */
export const enum E_GameClientConfig {
    /**是否使用UI图集 */
    UseUIPacker = 1,
    /**UI图集数量 */
    UIPacketSize = 0,

    /**设计宽 */
    DesignWidth = 720,
    /**设计高 */
    DesignHeight = 1280,

    /**自动旋转 */
    DesignAutoRotate = 0,
    /**累积显示多少个窗体后不显示中间窗体 */
    WndUnVisibleCount = 5,

    /**帧数 */
    FPS = 60,
    /**帧数间的时间间隔 */
    DT = 1000 / E_GameClientConfig.FPS,
    /**spine帧时间 */
    SpineDt = 1000 / 30
}