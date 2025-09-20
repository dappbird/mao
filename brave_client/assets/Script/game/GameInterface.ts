import { LabelUtils } from "../api/nodes/label/LabelUtils";
import { DynamicAtlasManager_maxFrameSize } from "../api/nodes/utils/PrefabRefCtrl";
import { E_GameClientConfig } from "./E_GameClientConfig";
import { GameMain } from "./GameMain";

const { ccclass, property } = cc._decorator;

/**游戏入口 */
@ccclass
export default class GameInterface extends cc.Component {
    /**帧间隔 */
    private static readonly FPS_DT = E_GameClientConfig.DT / 1000;
    /**间隔累计时间 */
    protected frameDuraction = 0;
    /**更新过 */
    protected needCallLateUpdate = false;

    @property({
        type: cc.Font,
        tooltip: '游戏默认字体'
    })
    gameFont: cc.Font = null;

    update(dt: number) {
        let fdt = GameInterface.FPS_DT;
        this.frameDuraction += dt;
        if (this.frameDuraction > fdt) {
            this.frameDuraction -= fdt;
            this.needCallLateUpdate = true;
            GameMain.update();
        }
    }

    lateUpdate() {
        if (this.needCallLateUpdate) {
            this.needCallLateUpdate = false;
            GameMain.lateUpdate();
        }
        LabelUtils.checkCacheImageFullAndReset();
    }

    onLoad() {
        GameMain.onLoad();
    }

    start() {
        cc.view.enableAntiAlias(true);
        // cc.systemEvent.setAccelerometerEnabled(true); //需要加速度传感器的时候要开
        // 动态合图
        cc.macro.CLEANUP_IMAGE_CACHE = false;
        cc.dynamicAtlasManager.maxFrameSize = DynamicAtlasManager_maxFrameSize;
        cc.dynamicAtlasManager.enabled = true;

        // LabelUtils.DEFAULT_FONT = this.gameFont;

        //进入游戏
        GameMain.start(this.node);
    }
}