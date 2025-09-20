import { IAsync } from "../../api/event/IAsync";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { E_GameMainPage } from "../../data/defines/E_GameMainPage";
import { CDGuideText } from "../../data/excel/CDGuideText";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndGuide } from "./WndGuide";
/**关闭引导手指 */
export const GOGUIDE_CLOSE_FINGER_EVENT = 'GOGUIDE_CLOSE_FINGER_EVENT';

/**是否改名成功事件(强制引导特殊处理) */
export const GOGUIDE_CHANGE_NAME_EVENT = 'GOGUIDE_CHANGE_NAME_EVENT';

/**强制引导工具类 */
export abstract class guideTool {
    /**是否开启强制引导 */
    public static isShowGuide = true;
    /**储存步骤索引 */
    public static guideIdxStorageIdx = 'guideIdxStorageIdx';
    /**引导步骤 */
    public static guideIdx: number;
    /**引导中 */
    public static isGuideing: boolean = false;
    /** 开始搜索节点*/
    public static searchGuide: boolean = false;
    /**引导目标名称信息列表 */
    public static guideList: string[] =//12
        [
            'guide_confirm_btn', //step0
            'guide_event_icon',//step1
            'guide_biaoti',//step2
            'guide_battle_baoxiang',//step3
            'guide_lotterycoin',//step4
            'guide_jinbizhuangb_Btnten',//step5
            'guide_getReward_close',//step6
            'guide_battle_juese',//step7
            'guide_equipIcon_first',//step8
            'guide_equipWearBtn',//step19
            'guide_battle_zhandou',//step10
            'guide_main_zhuxian_btn',//step11
        ]

    /**初始化 */
    public static init() {
        if (!this.isShowGuide) {
            return;
        }
        let curIdx = +MyServer.sdPlayer.clientStorage.getInfo(this.guideIdxStorageIdx);
        this.searchGuideNode();
        this.guideIdx = curIdx >= 0 ? curIdx : 0;
        let maxGuideIdx = this.guideList.length - 1;
        let curGuideIdx = this.guideIdx;
        if (curGuideIdx > maxGuideIdx) {
            return;
        }

        WndGuide.open();
    }

    /**搜索引导节点 */
    public static searchGuideNode(): void {
        let base = WndMgr.getBaseLayer();
        ITimer.frameLoop(2, this, () => {
            if (this.searchGuide) {
                let targetNd = NodeUtils.getChildByName(base, this.guideList[this.guideIdx]);
                if (targetNd) {
                    this.searchGuide = false;
                    WndGuide.open();
                }
            }
        })
    }

    /**引导步骤递增
     * 
     * @param number 增加的步骤数
     */
    public static addGuideIdx(number: number) {
        this.guideIdx += number;
        IAsync.on(Proto.reqSetClientInfo(this.guideIdxStorageIdx, this.guideIdx.toString()), this, (code: number) => {
            // if (0 === code) {

            // }
            return true;
        });
        // Loader.setLocalStorage(this.guideIdxStorageIdx, this.guideIdx.toString());
    }

    public static openViewByGuideIdx(guideIdx: number) {
        switch (guideIdx) {
            case 2: {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Hero);
                break
            }
        }
    }

    /**引导特效 */
    public static addGuideSpine(parent: cc.Node) {
        Spine.createAsync('yindao/yindao', (sp: Spine) => {
            if (!sp) {
                return
            }
            sp.parent = parent;
            sp.play('yindao', true);
        }, parent)
    }

    /**引导描述 */
    public static getGuideText(): string {
        let idx = this.guideIdx;
        let data = CDGuideText.getData(idx + 1);
        let l = LanguageUtils.getV(data.desc[0]);
        return l;
    }

    /**获取引导步骤 */
    public static getGuideIdx() {
        let idx = +MyServer.sdPlayer.clientStorage.getInfo(this.guideIdxStorageIdx);
        return idx;
    }

    /**通过引导步骤 获取引导按钮名称 */
    public static getGuideBtnNameByIdx(idx: number) {
        let name = this.guideList[idx];
        return name;
    }

    /**获取当前引导按钮节点 */
    public static getCurGuideBtnNode(): cc.Node {
        let base = WndMgr.getBaseLayer();
        let idx = guideTool.guideIdx;
        let curGuideNode = NodeUtils.getChildByName(base, this.guideList[idx]);
        return curGuideNode;
    }


    /**引导漫画描述索引 */
    public static getAnimLabelIdxArr(): number[] {
        let strArr = [5200511, 5200512, 5200513, 5200514, 5200515, 5200516, 5200517];
        return strArr;
    }

}