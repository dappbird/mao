import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { E_CDHangUp } from "../../data/excel/CDHangUp";
import { CDHangUpGlobal, E_CDHangUpGlobal } from "../../data/excel/CDHangUpGlobal";
import { MyServer } from "../../data/MyServer";
import { SDHandUp } from "../../data/server/SDHangUp";
import { WndGetReward } from "../com/WndGetReward";
import { guideTool } from "../guide/guideTool";
import { WndhandUpReward } from "../handUpReward/WndhandUpReward";
import { WndSignIn } from "../walfare/WndSignIn";
import { WndGameMain } from "./WndGameMain";


/**大厅自动打开页面 */
export class HallAutoOpenCheck {

    /**检测打开的窗体序号 */
    private static checkOpenWndIndex = 0;
    /**检测函数 */
    private static checkFuncs: Function[] = [];

    /**初始化 */
    public static init(): void {
        this.stop();
        ITimer.frameLoop(1, this, this.frameLoop);
        if (this.checkFuncs.length > 0) {
            return;
        }

        this.checkFuncs.push(
            this.openHangUpReward,
            this.openSignInWnd,
        );
    }

    /**
     * 停止
     */
    public static stop(): void {
        this.checkOpenWndIndex = 0;
        ITimer.clear(this, this.frameLoop);
    }


    /**
     * 检测打开窗体
     */
    protected static frameLoop(): void {
        if (!WndMgr.isInTop(WndGameMain)) {
            return;
        }

        if (WndMgr.getWindowsByClass(WndGetReward)) {
            return;
        }

        if (this.checkOpenWndIndex >= this.checkFuncs.length) {
            this.stop();
            return;
        }

        while (this.checkOpenWndIndex < this.checkFuncs.length) {
            this.checkFuncs[this.checkOpenWndIndex++]();
            if (!WndMgr.isInTop(WndGameMain)) {
                break;
            }
        }
    }


    /**
     * 挂机奖励
     */
    private static openHangUpReward(): void {

        // const beforedawn = TimerUtils.getDayZeroTime(ITimer.getServerTime());
        // let lastLoginTime = MyServer.sdPlayer.playerInfo.lastLoginTime;
        // let dropContent = MyServer.sdPlayer.battleStage.hangUpReward;
        // let itemLen = dropContent.getItemKeys();
        // let equipLen = dropContent.getEquipKeys();
        // let hasDrop = itemLen.length > 0 || equipLen.length > 0;
        // if ((beforedawn > lastLoginTime) && hasDrop) {
        //     WndhandUpReward.open();
        // }

        let handTime = SDHandUp.getHangUpTime(MyServer.sdPlayer);
        let targerTime = CDHangUpGlobal.getData(1).value;
        let min = handTime > 0 ? ((handTime / 1000) / 60) : 0;
        if (min > targerTime) {
            WndhandUpReward.open();
        }
    }


    /**
     * 打开签到界面
     */
    private static openSignInWnd(): void {
        let sdp = MyServer.sdPlayer;
        const sign = sdp.welfare.signIn;
        let guideIdx = guideTool.getGuideIdx();
        const isGuideMax = guideIdx > guideTool.guideList.length - 1;
        const now = TimerUtils.getDayZeroTime(ITimer.getServerTime());
        if (isGuideMax && (sign.signDay === 0 || now > sign.lastSignTime)) {
            WndSignIn.open();
        }
    }
}