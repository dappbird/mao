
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
import { WndConfirmDialog } from "../com/WndConfirmDialog";
import { MissionBtn } from "../mission/MissionBtn";
import { DelegatesTool } from "./DelegatesTool";
import { EVENT_DELEGATES_ENTERSTATE } from "./WndDelegatesMain";
import { RandomEventItem } from "../../data/struct/RandomEventItem";

/**委托任务详情*/
export class WndDelegatesDetail extends PrefabUIWnd {
    /**当前委托任务ID */
    missionID: number = null;
    /**当前委托任务数据 */
    missionData: CDMission;
    /**任务数据 */
    RandomEventItem: RandomEventItem;
    /**初始化 */
    public init(): void {
        this.loadUIPrefab('delegates/delegates_detail');
        let RandomEventItem = DelegatesTool.getRandomEventItem();
        if (!RandomEventItem) {
            SuspendTip.add('RandomEventItem  null');
            this.close();
            return;
        }
        this.RandomEventItem = RandomEventItem[0];
        this.missionID = RandomEventItem[0].randomMissionConfigId;
        this.missionData = CDMission.getData(this.missionID);
    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        NodeUtils.touchNodesOutside([node], this);
        let sdp = MyServer.sdPlayer;
        const nowTime = ITimer.getServerTime();
        const progress: number[] = [];
        SDMission.getMissionProgress(sdp, this.missionData, nowTime, progress);
        //标题
        {
            let title = NodeUtils.getChildByName(this.prefabUINode, 'title_lb');
            let key = LanguageUtils.getV(1701);
            title.getComponent(cc.Label).string = key;
        }

        //进度
        {
            let title_progresslb = NodeUtils.getChildByName(this.prefabUINode, 'title_progresslb');
            let key = LanguageUtils.getV(1707);
            title_progresslb.getComponent(cc.Label).string = key;
            let progress_content = NodeUtils.getChildByName(this.prefabUINode, 'progress_content');
            progress_content.getComponent(cc.RichText).string = LanguageUtils.getV(615) + ":" + DelegatesTool.getReqContent(sdp, this.missionID);
        }

        //要求
        {
            let title_reqlb = NodeUtils.getChildByName(this.prefabUINode, 'title_reqlb');
            let key = LanguageUtils.getV(1703);
            title_reqlb.getComponent(cc.Label).string = key;
            let req_content = NodeUtils.getChildByName(this.prefabUINode, 'req_content');
            let taskName = LanguageUtils.getV(this.missionData.desc).replace('%s', progress[1].toString());
            req_content.getComponent(cc.RichText).string = taskName;

        }
        //领取
        {

            let btn_rec = NodeUtils.getChildByName(this.prefabUINode, 'btn_rec');
            let key = LanguageUtils.getV(603);
            btn_rec.children[0].getComponent(cc.Label).string = key;
            btn_rec.gray = true;
            /**更新按钮状态 */
            let updateState = () => {
                let isCanRec = SDMission.isMissionComplete(sdp, this.missionID, nowTime);
                if (isCanRec) {
                    Button.addDefaultListener(btn_rec, () => {
                        IAsync.dispatch(EVENT_DELEGATES_ENTERSTATE, false);
                        MissionBtn.getReward(btn_rec, this.missionID, () => {
                            this.close();
                        });
                        // btn_rec.children[0].getComponent(cc.Label).string = key;
                        // btn_rec.gray = true;
                    })
                    btn_rec.gray = false;
                    ITimer.clear(btn_rec, updateState);
                }
            }

            ITimer.frameLoop(1, btn_rec, updateState);
        }
        //放弃按钮
        {
            let btn_giveUp = NodeUtils.getChildByName(this.prefabUINode, 'btn_giveUp');
            let key = LanguageUtils.getV(1709);
            btn_giveUp.children[0].getComponent(cc.Label).string = key;
            Button.addDefaultListener(btn_giveUp, () => {
                let title = LanguageUtils.getV(1709);
                let content = LanguageUtils.getV(1710);
                let cb = (state) => {
                    if (state === 1) {
                        IAsync.on(Proto.reqRandomEventRejectMission(this.RandomEventItem.eventId), this, (code: number, eventId: number) => {
                            if (code === 0) {
                                //IAsync.dispatch(EVENT_DELEGATES_ENTERSTATE, false);
                                this.close();
                            }

                        })


                    }
                }
                WndConfirmDialog.open(title, content, cb);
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
        DelegatesTool.initRewardList(drop, itemPrefab, scrollRoot);
    }

}