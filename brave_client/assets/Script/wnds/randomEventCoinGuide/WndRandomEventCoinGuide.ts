import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { CDRandomEvent } from "../../data/excel/CDRandomEvent";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";

/**随机事件 小玩法 点击界面获得奖励 */
export class WndRandomEventCoinGuide extends PrefabUIWnd {
    /**点击次数(用于计算奖励数) */
    clickNum: number = 0;
    /**倒计时 s */
    countNum: number = 0;
    timeLb: cc.Label;
    /**随机事件配置 */
    config: CDRandomEvent;
    /**初始化 */
    public init(config: CDRandomEvent): void {
        this.setAutoMask(false);
        this.countNum = config.time;
        this.config = config;
        this.loadUIPrefab('randomEventCoinGuide/randomEventCoinGuide');


    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        const mask = NodeUtils.getChildByName(node, 'mask');
        const circle_light = NodeUtils.getChildByName(node, 'circle_light');
        const tips = NodeUtils.getChildByName(node, 'tips');
        const count_lb = NodeUtils.getChildByName(node, 'count_lb')
        let tipStr = LanguageUtils.getV(1711);
        tips.getComponent(cc.Label).string = tipStr;
        let timedes = TimerUtils.getTimeDesc(this.countNum * 1000, 2);
        this.timeLb = count_lb.getComponent(cc.Label);
        count_lb.getComponent(cc.Label).string = timedes;
        Button.addDefaultListener(node, () => {
            this.clickNum++;
            if (mask.active) {
                mask.active = false;
                circle_light.active = false;
                tips.active = false;
                this.countDown();
            }
        }, cc.Button.Transition.COLOR);
    }

    /*倒计时 */
    private countDown() {
        let updateCount = () => {
            this.countNum--;
            this.timeLb.string = TimerUtils.getTimeDesc(this.countNum * 1000, 2);
            if (this.countNum <= 0) {
                ITimer.clear(this, updateCount);
                this.close();
            }

        }
        ITimer.frameLoop(60, this, updateCount);
    }
}

