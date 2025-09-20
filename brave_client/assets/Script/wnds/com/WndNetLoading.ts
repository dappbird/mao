import { MyImage } from "../../api/nodes/MyImage";
import { E_WndPriority, Wnd } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { MyServer } from "../../data/MyServer";


/**联网中 */
export class WndNetLoading extends Wnd {
    /**loading显示出来的时间 */
    public static VISIBLE_TIME = 618;
    /**要显示的KEY */
    private static showKeyList: string[] = [];

    /**添加需要显示 */
    public static addShow(k: string): void {
        const idx = this.showKeyList.indexOf(k);
        if (idx === -1) {
            this.showKeyList.push(k);
        }
        const wnd = WndMgr.getWindowsByClass(WndNetLoading);
        if (!wnd) {
            WndNetLoading.open();
        }
    }

    /**移除需要显示 */
    public static removeShow(k: string): void {
        const idx = this.showKeyList.indexOf(k);
        if (idx === -1) {
            return;
        }

        this.showKeyList.splice(idx, 1);

        const wnd = WndMgr.getWindowsByClass(WndNetLoading);
        if (wnd) {
            if (this.showKeyList.length <= 0) {
                wnd.close();
            }
        }
        else {
            if (this.showKeyList.length > 0) {
                WndNetLoading.open();
            }
        }
    }

    public constructor() {
        super();
        this.wndResetOtherWndFocus = false;
    }

    public close(notUpdate?: boolean): void {
        super.close(notUpdate);
        WndNetLoading.showKeyList.length = 0;
    }

    public init(): void {
        if (MyServer.bOfflineTipWndExist) {
            this.close();
            return;
        }

        const circle = new MyImage('images/tongyong/zhuanquan.png');
        circle.pos(0, 0);
        this.addChildAtOrder(circle, 1);

        const dr = 270 / E_TimeConfig.Second;
        ITimer.frameLoop(1, this, () => {
            circle.angle -= dr * ITimer.getDt();
        });
    }
}

WndMgr.register(WndNetLoading, E_WndPriority.LOADING);