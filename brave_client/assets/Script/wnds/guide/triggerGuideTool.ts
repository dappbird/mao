
import { IAsync } from "../../api/event/IAsync";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_WndPriority } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { E_GameMainPage } from "../../data/defines/E_GameMainPage";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { CDGuideText } from "../../data/excel/CDGuideText";
import { MyServer } from "../../data/MyServer";
import { SDFuction } from "../../data/server/SDFuction";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndGameMain } from "../hall/WndGameMain";
import { WndTriggerGuide } from "./WndTriggerGuide";

/**储存引导数据KEY */
export const SAVE_TRIGGER_ISGUIDE = 'SAVE_TRIGGER_ISGUIDE';

/**引导信息类型限制 */
interface guideListType {
    [key: number]: string[],
}

/**触发引导 工具类*/
export abstract class triggerGuideTool {
    /**是否开启触发引导 */
    public static isShowGuide = true;
    /**当前引导的分组 */
    public static curGuideGroup: number = null;
    /**当前引导步骤 */
    public static curGuideIdx: number = null;
    /**引导步骤数据列表 */
    public static guideDataList: CDGuideText[] = null;

    /**已经引导过的列表 */
    public static alGuidedData: Record<number, boolean> = null;
    /**需要引导的 功能解锁ID */
    public static unLockIDList: number[] = [
        305, 306, 302, 307, 303,
        304, 202, 203, 205, 102,
        103, 104, 401
    ]

    /**引导中 */
    public static isGuideing: boolean = false;
    /** 开始搜索节点*/
    public static searchGuide: boolean = false;
    /**引导信息列表 */
    public static guideList: guideListType =
        {
            8: ['guide_battle_ronglu', 'guide_equiprecast'],
            9: ['guide_battle_ronglu', 'guide_equipxilian'],
            10: ['guide_battle_ronglu', 'guide_equipqianghua'],
            11: ['guide_battle_ronglu', 'guide_equipchuiqu'],
            12: ['guide_battle_ronglu', 'guide_equipzhuanhua'],
            13: ['guide_battle_ronglu', 'guide_equipjinjie'],
            14: ['guide_battle_shijie', 'guide_trialTower', 'guide_trialChangeBtn'],
            15: ['guide_battle_shijie', 'guide_worldBoss', 'guide_worldboss_btn_fight'],
            16: ['guide_battle_shijie', 'guide_Arena', 'guide_Arena_challenge_btn'],
            17: ['guide_battle_juese', 'guide_talentBtn', 'guide_tianfu_nengliang', 'guide_button_c'],
            18: ['guide_battle_juese', 'guide_tranBtn', 'guide_btn_one'],
            19: ['guide_battle_juese', 'guide_masteryBtn', 'guide_btn_levelup'],
            20: ['guide_battle_chongwu', 'guide_btn_embattle', 'guide_btn_goto', 'guide_btn_battle'],

        }


    /**初始化 */
    public static init() {
        this.searchGuideNode();
        this.openGuide();
        this.alGuidedData = this.getAlGuideData();
    }

    /**打开引导 */
    public static openGuide() {
        if (!this.isShowGuide) {
            return;
        }

        let idList = this.unLockIDList;
        ITimer.frameLoop(1, this, () => {
            /**当前已经在引导就不引导 */
            if (this.isGuideing) {
                return;
            }
            /**主界面上有弹界面 不引导 */
            let wndStack = WndMgr.getWndStacks();
            let normalWnd = wndStack[E_WndPriority.NORMAL];
            if (normalWnd.length > 1) {
                return;
            }
            /**当前不是战斗界面不引导 */
            if (WndGameMain.curOpenPageIndex !== E_GameMainPage.Battle) {
                return;
            }
            for (let i = 0; i < idList.length; ++i) {
                /**当前已经在引导就不引导 */
                if (this.isGuideing) {
                    return;
                }
                /**是否解锁 */
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, idList[i]);
                let data = this.getGuideData(idList[i]);
                if (data.length > 0) {
                    let isGuided = this.alGuidedData[data[0].group];
                    if (isGuided) {
                        continue;
                    }
                    if (!isUnlock) {
                        continue
                    }
                    /**宠物上阵必须等有宠物在引导 */
                    if (idList[i] === E_FunctionUnLockId.petEnter) {
                        let pet = MyServer.sdPlayer.petManager.getOwnedList();
                        if (pet.length <= 0) {
                            continue;
                        }
                    }
                    this.curGuideGroup = data[0].group;
                    this.guideDataList = null;
                    this.guideDataList = data;
                    this.curGuideIdx = 0;
                    this.isGuideing = true;
                    WndTriggerGuide.open();
                }
            }
        })
    }

    /**获取引导描述 */
    public static getGuideText(): string {
        let guideIdx = this.curGuideIdx;
        let guideData = this.guideDataList;
        if (guideData && guideData.length > 0 && guideData[guideIdx]) {
            let desIdx = guideData[guideIdx].desc[0];
            let des = LanguageUtils.getV(desIdx);
            return des;
        }
        return '';

    }

    /**获取已经引导的数据 */
    public static getAlGuideData(): Record<number, boolean> {
        let data = MyServer.sdPlayer.clientStorage.getInfo(SAVE_TRIGGER_ISGUIDE);
        if (!data) {
            return {};
        }
        let parse: Record<number, boolean> = JSON.parse(data);
        return parse;
    }

    /** 完成引导保存已经引导的数据*/
    public static savaAlGuideData() {
        this.alGuidedData[this.curGuideGroup] = true;
        this.curGuideIdx = 0;
        let strData = JSON.stringify(this.alGuidedData);
        IAsync.on(Proto.reqSetClientInfo(SAVE_TRIGGER_ISGUIDE, strData), this, (code: number) => {
            return true;
        });
    }

    /**获取当前引导按钮节点 */
    public static getCurGuideBtnNode(): cc.Node {
        let base = WndMgr.getBaseLayer();
        let idx = this.curGuideIdx;
        let curGuideNode = NodeUtils.getChildByName(base, this.guideList[this.curGuideGroup][idx]);
        return curGuideNode;
    }

    /** 当前要引导的列表*/
    public static getCurGuideList(): string[] {
        let group = this.curGuideGroup;
        return this.guideList[group];
    }

    /**搜索引导节点 */
    public static searchGuideNode(): void {
        let base = WndMgr.getBaseLayer();
        ITimer.frameLoop(3, this, () => {
            if (this.searchGuide) {
                let targetNd = NodeUtils.getChildByName(base, this.guideList[this.curGuideGroup][this.curGuideIdx]);
                if (targetNd) {
                    this.searchGuide = false;
                    if (!WndMgr.getWindowsByClass(WndTriggerGuide)) {
                        WndTriggerGuide.open();
                    }
                }
            }
        })
    }

    /**引导步骤递增
     * 
     * @param number 增加的步骤数
     */
    public static addGuideIdx(number: number) {
        this.curGuideIdx += number;
    }

    /**通过解锁ID获取对应需要引导的数据列表 */
    public static getGuideData(unlockid: number): CDGuideText[] {
        let vec: CDGuideText[] = [];
        let data = CDGuideText.datas.getValues();
        for (let i = 0; i < data.length; ++i) {
            if (unlockid === data[i].unlockId) {
                vec.push(data[i]);
            }
        }
        return vec;
    }
}