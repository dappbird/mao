import { IAsync } from "../../api/event/IAsync";
import { ISync } from "../../api/event/ISync";
import { Loader } from "../../api/io/Loader";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PrefabRefCtrl } from "../../api/nodes/utils/PrefabRefCtrl";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { EVENT_TIMER_FRAME_TIME_UPDATE, ITimer } from "../../api/timer/ITimer";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { DataUpdateCtrl } from "../../data/DataUpdateCtrl";
import { ExcelData } from "../../data/excel/ExcelData";
import { CEExcel } from "../../data/excel_extend/CEExcel";
import { MyServer } from "../../data/MyServer";
import { RedSpot } from "../../data/RedSpot";
import { SDMission } from "../../data/server/SDMission";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { E_GameClientConfig } from "../../game/E_GameClientConfig";
import { BattleInterface } from "../battle/BattleInterface";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndGuideAnim, WndGuideAnim_isShow } from "../guide/WndGuideAnim";
import { WndGameMain } from "../hall/WndGameMain";



/**登录加载窗体 */
export class WndLoginLoading extends PrefabUIWnd {

    /**预加载的大图合集 */
    private static readonly PRE_LOAD_PLISTS = [
        'scene_1',
    ];

    /**预加载的预制体 */
    private static readonly PRE_LOAD_PREFABS = [

        'ui/com/suspend_tip',
        'ui/com/get_reward',
        'ui/com/confirm',

        'ui/bottom',
        'ui/top',
        'main/battle_stage_info',
        'main/main_stage_info',
        'main/random_event',
        'zhuangbei/zhuangbei',
        'pet/pet_main',
        'lottery/lottery_main',
        'zhuangbei/equip_detail',
        'zhuangbei/wupinkuang_01',
        'zhuangbei/wupinkuang_02',
    ];

    /**UI载入进度 */
    protected uiImageLoadIndex = 1;
    /**预制体载入进度 */
    protected prefabLoadIndex = 0;
    /**大图载入进度 */
    protected plistLoadIndex = 0;

    /**构造函数 */
    public constructor() {
        super();
        this.wndAutoMask = false;
    }

    public init(): void {
        this.loadUIPrefab('login/login_loading');
        WndLoginLoading.loadExcelConfig(undefined);
    }

    protected initPrefabUI(node: cc.Node): void {
        //进入游戏
        MyServer.isOnLine = true;

        //提示语

        //进度条显示
        {
            const maxShowCount = 60 * 5; //预计给的加载时间
            const excelCount = ExcelData.loadMaxCount;
            const uiCount = E_GameClientConfig.UIPacketSize || 1;
            const plistCount = WndLoginLoading.PRE_LOAD_PREFABS.length || 1;
            const prefabCount = WndLoginLoading.PRE_LOAD_PREFABS.length || 1;

            let showCount = maxShowCount * 0.1;

            this.updateBar(0.05);

            ITimer.frameLoop(1, this, () => {
                let excelIndex = ExcelData.loadedCount;
                let uiIndex = this.uiImageLoadIndex;

                if (0 === E_GameClientConfig.UseUIPacker) {
                    uiIndex = uiCount;
                }

                if (showCount < maxShowCount) {
                    showCount++;
                }

                let v = excelIndex / excelCount * 0.25;
                v += uiIndex / uiCount * 0.1;
                v += this.prefabLoadIndex / prefabCount * 0.25;
                v += this.plistLoadIndex / plistCount * 0.25;
                v = Math.max(v, showCount / maxShowCount);
                if (v > 0.99) {   //根据画的图片改的值
                    v = 0.99;
                }
                this.updateBar(v);
            });
        }

        //开始载入配置数据           
        WndLoginLoading.loadExcelConfig(this);
    }


    /**更新进度条 */
    private updateBar(v: number): void {
        const bar_bg = NodeUtils.getChildByName(this.prefabUINode, 'bar_bg');
        const bar = NodeUtils.getChildByName(bar_bg, 'bar');
        const word = NodeUtils.getChildByName(bar_bg, 'word').getComponent(cc.Label);
        bar.width = (bar_bg.width - 15) * v;
        word.string = Math.floor(v * 100) + '%';
    }


    /**载入EXCEL配置数据*/
    public static loadExcelConfig(loadingWnd: WndLoginLoading): void {
        let myself = this;
        ExcelData.loadData();

        //载入数据
        let notPreload = true;
        let loadingCheck = () => {
            let count = ExcelData.loadMaxCount;
            if (count <= 0) {
                return true;
            }

            const loaded = ExcelData.loadedCount;
            if (loaded >= count) {
                ITimer.clear(myself, loadingCheck);
                WndLoginLoading.loadUIImage(loadingWnd);
                return false;
            }

            //预加载UI图集
            if (loaded > 0 && notPreload) {
                notPreload = false;
                WndLoginLoading.loadUIImage(undefined);
            }
            return true;
        };
        if (loadingCheck()) {
            ITimer.frameLoop(1, myself, loadingCheck);
        }
    }


    /**载入UI图片 */
    private static loadUIImage(loadingWnd: WndLoginLoading): void {
        if (E_GameClientConfig.UseUIPacker === 0) {
            if (loadingWnd) {
                loadingWnd.loadPlist();
            }
            return;
        }

        //真实进度
        let loadIndex = 1;
        let uiCount = E_GameClientConfig.UIPacketSize;
        let url: string;
        let loadingCheck = () => {
            loadIndex++;
            if (loadingWnd && loadingWnd.uiImageLoadIndex < loadIndex) {
                loadingWnd.uiImageLoadIndex = loadIndex;
            }

            //载入完毕
            if (loadIndex > uiCount) {
                if (loadingWnd) {
                    loadingWnd.loadPlist();
                }
                return;
            }

            //载入下一个
            url = ApiUtils.ResURL + 'packer/ui' + loadIndex;
            Loader.load(url, loadingCheck, cc.SpriteAtlas);
        };

        loadingCheck();
    }


    /**载入图集 */
    private loadPlist(): void {
        const plistList = WndLoginLoading.PRE_LOAD_PLISTS;
        const allCount = plistList.length;

        this.plistLoadIndex = 0;

        //加载完毕
        const loadComplete = () => {
            if (this.plistLoadIndex === allCount) {
                this.loadPrefab();
            }
            else {
                let idx = this.plistLoadIndex;
                this.plistLoadIndex++;
                Loader.load('plist/' + plistList[idx], loadComplete, cc.SpriteAtlas);
            }
        };
        loadComplete();
    }


    /**载入预制件 */
    private loadPrefab(): void {

        const prefabs = WndLoginLoading.PRE_LOAD_PREFABS;
        const allCount = prefabs.length;

        this.prefabLoadIndex = 0;

        //加载完毕
        const loadComplete = (res: any) => {
            if (res && (res instanceof cc.Prefab)) {
                PrefabRefCtrl.addDonotReleasePrefab(res);
            }
            if (this.prefabLoadIndex === allCount) {
                ITimer.clearAll(this);
                this.allResLoadComplete();
            }
            else {
                let idx = this.prefabLoadIndex;
                this.prefabLoadIndex++;
                Loader.load('prefabs/' + prefabs[idx], loadComplete, cc.Asset);
            }
        };
        loadComplete(null);
    }


    /**载入完毕 */
    private allResLoadComplete(): void {

        BattleInterface.destroy();

        // WndMgr.clear();
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Login));
        ISync.on(EVENT_TIMER_FRAME_TIME_UPDATE, WndLoginLoading, WndLoginLoading.onFrameTimeUpdate);

        CEExcel.init();

        //进入游戏
        RedSpot.init();                     //红点事件初始化
        DataUpdateCtrl.init();              //跨天等更新

        BattleInterface.init();
        MyServer.initChat();
        const isShow = MyServer.sdPlayer.clientStorage.getInfo(WndGuideAnim_isShow);
        if (!isShow) {
            WndGuideAnim.open();
        }
        else {
            //进入游戏第一个窗体
            WndGameMain.open();
            ITimer.once(3680, this, () => {
                WndMgr.keepTo(WndGameMain);
            });
        }

        // SDActivity.getOpenStatus(MyServer.sdPlayer, 102);

    }


    /**
     * 帧时间更新
     */
    private static onFrameTimeUpdate(): void {
        if (!MyServer.isOnLine) {
            return;
        }
        SDMission.resetClientFrameMission(ITimer.getFrameTime());
    }
}