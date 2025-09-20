
import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDMission } from "../../data/server/SDMission";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { DelegatesTool } from "./DelegatesTool";

/**储存当前委托任务ID */
export const Delegates_missionID_Tag = 'Delegates_missionID_Tag';
/**入口图标状态事件 */
export const EVENT_DELEGATES_ENTERSTATE = 'EVENT_DELEGATES_ENTERSTATE';

/**随机事件----委托任务*/
export class WndDelegatesMain extends PrefabUIWnd {
    /**当前委托任务ID */
    missionID: number = null;
    /**当前委托任务数据 */
    missionData: CDMission;
    /**事件ID */
    eventID: number;
    /**初始化 */
    public init(eventId: number): void {
        this.loadUIPrefab('delegates/delegates_main');
        this.eventID = eventId;

        let RandomEventItem = DelegatesTool.getRandomEventItem();
        if (!RandomEventItem) {
            SuspendTip.add('RandomEventItem  null');
            this.close();
            return;
        }
        this.missionID = RandomEventItem[0].randomMissionConfigId;
        this.missionData = CDMission.getData(this.missionID);
    }

    /**UI初始化 */
    protected initPrefabUI() {
        let sdp = MyServer.sdPlayer;
        const progress: number[] = [];
        const nowTime = ITimer.getServerTime();
        SDMission.getMissionProgress(sdp, this.missionData, nowTime, progress);
        // NodeUtils.touchNodesOutside([NodeUtils.getChildByName(this.prefabUINode, 'ditu_mianban')], this);
        //标题
        {
            let title = NodeUtils.getChildByName(this.prefabUINode, 'title_lb');
            let key = LanguageUtils.getV(1701);
            title.getComponent(cc.Label).string = key;
        }

        //描述
        {
            let desTitle = NodeUtils.getChildByName(this.prefabUINode, 'title_des_lb');
            let key = LanguageUtils.getV(1715);
            desTitle.getComponent(cc.Label).string = key;
            let des_str = NodeUtils.getChildByName(this.prefabUINode, 'des_str');
            let content = LanguageUtils.getV(1702);
            content = content.replace(/\\n/g, '\n');
            des_str.getComponent(cc.RichText).string = content;
        }

        //要求
        {
            let desTitle = NodeUtils.getChildByName(this.prefabUINode, 'des_req_lb');
            let key = LanguageUtils.getV(1703);
            desTitle.getComponent(cc.Label).string = key;
            let req_str = NodeUtils.getChildByName(this.prefabUINode, 'req_str');
            let taskName = LanguageUtils.getV(this.missionData.desc).replace('%s', progress[1].toString());
            let content = taskName + '(' + DelegatesTool.getReqContent(sdp, this.missionID, this.missionData) + ')';
            req_str.getComponent(cc.RichText).string = content;
        }
        //领取
        {
            let btn_rec = NodeUtils.getChildByName(this.prefabUINode, 'btn_rec');
            let key = LanguageUtils.getV(603);
            btn_rec.children[0].getComponent(cc.Label).string = key;
            Button.addDefaultListener(btn_rec, () => {
                IAsync.on(Proto.reqRandomEventRecvMission(this.eventID), this, (code: number, eventId: number) => {
                    // IAsync.dispatch(EVENT_DELEGATES_ENTERSTATE, true);
                    this.close();
                })
            })
        }
        //拒绝按钮
        {
            let btn_giveUp = NodeUtils.getChildByName(this.prefabUINode, 'btn_giveUp');
            let key = LanguageUtils.getV(1705);
            btn_giveUp.children[0].getComponent(cc.Label).string = key;
            Button.addDefaultListener(btn_giveUp, () => {
                IAsync.on(Proto.reqRandomEventRejectMission(this.eventID), this, (code: number, eventId: number) => {
                    this.close();
                })
            })
        }
        let levelUpNeedNum = NodeUtils.getChildByName(this.prefabUINode, 'levelUpNeedNum');
        levelUpNeedNum.getComponent(cc.Label).string = LanguageUtils.getV(1704);
        this.initRewardList();
    }

    /**奖励预览 */
    private initRewardList() {
        let dropID = this.missionData.reward;
        const drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, dropID);
        let itemPrefab = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_01')
        let scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root')
        //生成列表
        DelegatesTool.initRewardList(drop, itemPrefab, scrollRoot);
    }

}