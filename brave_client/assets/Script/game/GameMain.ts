import AndroidCallBack from "../adapter/AndroidCallBack";
import { Api } from "../api/Api";
import { IAsync } from "../api/event/IAsync";
import { ISync } from "../api/event/ISync";
import { Loader } from "../api/io/Loader";
import { MathUtils } from "../api/math/MathUtils";
import { BatchDraw } from "../api/nodes/utils/BatchDraw";
import { NodeUtils } from "../api/nodes/utils/NodeUtils";
import { WndMgr } from "../api/nodes/wnd/WndMgr";
import { CallLater } from "../api/timer/CallLater";
import { EVENT_TIMER_FRAME_TIME_UPDATE, ITimer } from "../api/timer/ITimer";
import { Timer } from "../api/timer/Timer";
import { ApiUtils } from "../api/utils/ApiUtils";
import { DataUpdateCtrl } from "../data/DataUpdateCtrl";
import { MyServer } from "../data/MyServer";
import { BattleInterface } from "../wnds/battle/BattleInterface";
import { WndHotUpdate } from "../wnds/login/WndHotUpdate";
import { WndLogin } from "../wnds/login/WndLogin";
import { WndLoginBg } from "../wnds/login/WndLoginBg";
import { E_AsyncEvent } from "./E_AsyncEvent";
import { E_GameClientConfig } from "./E_GameClientConfig";
import { NodePrevProcess } from "./NodePrevProcess";
import { Reconnect } from "./Reconnect";


/**游戏入口 */
export abstract class GameMain {

    /**更新 */
    public static update(): void {
        BatchDraw.reset();
        ITimer.frameUpdate();
        ISync.dispatch(EVENT_TIMER_FRAME_TIME_UPDATE);
        Timer.sysTimer.update(Date.now());
    }

    /**固定更新 */
    public static lateUpdate(): void {
        CallLater.sysCallLater.update();
        NodeUtils.update();
        BatchDraw.update();
    }

    /**游戏初始化 */
    public static onLoad(): void {
        const design = cc.view.getDesignResolutionSize();
        WndMgr.designWidth = design.width;
        WndMgr.designHeight = design.height;
    }

    /**初始化游戏 */
    public static start(node: any): void {
        if (!(window as any).AndroidCallBack) {
            (window as any).AndroidCallBack = AndroidCallBack;
        }
        Api.init(node);
        MyServer.init();
        NodePrevProcess.init();
        Loader.setDynamicSpriteResCallback(this.addDynamicSpriteResCallback);
        WndLoginBg.open();
        this.startLoadUIImage();
    }


    /**
     * 动态资源回调地址
     */
    private static addDynamicSpriteResCallback(imgUrl: string): string {
        if (imgUrl.indexOf('com_res/random_event/') >= 0) {
            const idx = MathUtils.random(1, 34);
            return 'com_res/random_event/randomEvent_0' + (idx > 9 ? idx : ('0' + idx));
        }
        else if (imgUrl.indexOf('com_res/battle_buff/') >= 0) {
            return 'com_res/battle_buff/' + MathUtils.random(1211001, 1211049);
        }
        else if (imgUrl.indexOf('com_res/icons/') >= 0) {
            return 'com_res/icons/' + MathUtils.random(1110101, 1110125);
        }
        return null;
    }


    /**开始载入UI图片 */
    private static startLoadUIImage(): void {
        //不使用图集
        if (E_GameClientConfig.UseUIPacker === 0) {
            Loader.loadImageSizes(() => {
                this.uiLoadComplete();
            });
            return;
        }

        //发布模式，先加载一张
        const pre = ApiUtils.ResURL + ApiUtils.PackerUIVersion + 'packer/ui';
        if (ApiUtils.Released) {
            Loader.load(pre, this.uiLoadComplete.bind(this), cc.SpriteAtlas);
        }
        else {
            //调试模式，加载所有
            let loadIndex = 1;
            const loadNext = () => {
                if (loadIndex > E_GameClientConfig.UIPacketSize) {
                    this.uiLoadComplete();
                }
                else {
                    Loader.load(pre + (loadIndex > 1 ? loadIndex : ''), loadNext, cc.SpriteAtlas);
                    loadIndex++;
                }
            };
            loadNext();
        }
    }


    /**预加载的UI信息载入完毕, 开始进入游戏 */
    private static uiLoadComplete(): void {
        //debug 信息描边下
        {
            const panel = NodeUtils.getChildByName(cc.Canvas.instance.node.parent, 'RIGHT-PANEL');
            if (panel) {
                panel.color = cc.Color.BLACK;
                const ol = panel.addComponent(cc.LabelOutline);
                ol.width = 2;
                ol.color = cc.Color.WHITE;
            }
        }
        // ExcelData.loadData();
        IAsync.offCaller(this);
        Reconnect.init();
        /**热更新 */
        WndHotUpdate.open();
       // this.enterLogin();
    }


    /**重新登录 */
    public static reLogin(): void {

        BattleInterface.destroy();

        MyServer.init();
        DataUpdateCtrl.stop();
        WndMgr.clear();
        WndLoginBg.open();
        this.enterLogin();

        //广播事件
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Logout));
        ITimer.frameOnce(1, this, () => {
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.SDKPassportLogout));
        });
    }


    /**进入登陆 */
    public static enterLogin(): void {
        this.test();
        if (cc.director.getScene().name !== 'editor') {
            // WndTest.open();
            WndLogin.open();
        }
    }


    /**测试 */
    private static test(): void {
        // const year = 2022;
        // const month = 3;
        // const day = 1;
        // const hour = 9;
        // const minus = 15;
        // const secs = 53;


        // const ms = TimerUtils.getSpecialTime(year, month, day, hour, minus, secs);
        // // const t = TimerUtils.getDayZeroTime(now);
        // const date = new Date(ms);

        // console.log(date + '');
    }
}
