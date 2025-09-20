import { IAsync } from "./event/IAsync";
import { ISync } from "./event/ISync";
import { BigImage } from "./nodes/BigImage";
import { LocalStorage } from "./io/LocalStorage";
import { WndMgr } from "./nodes/wnd/WndMgr";
import { ITimer } from "./timer/ITimer";
import { Tween } from "./tween/Tween";
import { NodeUtils } from "./nodes/utils/NodeUtils";


/**通用接口入口 */
export abstract class Api {

    /**初始化 */
    public static init(node: any): void {
        NodeUtils.init();
        ITimer.init();
        LocalStorage.init();
        BigImage.init();
        WndMgr.init(node);
    }

    /**执行默认的释放行为 */
    public static offAll(target: any): void {
        IAsync.offCaller(target);
        ISync.offCaller(target);
        ITimer.clearAll(target);
        Tween.clearAll(target, true);
        //系统默认的
        cc.Tween.stopAllByTarget(target);
    }
}