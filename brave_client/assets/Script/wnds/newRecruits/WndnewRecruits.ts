import { IAsync } from "../../api/event/IAsync";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewCellCtrl, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { RewardScrollViewShow } from "../com/layers/RewardScrollViewShow";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { MissionCellOutUtils } from "../mission/MissionCellOutUtils";
import { MissionUtils } from "../mission/MissionUtils";
import { newRecruitsTool } from "./newRecruitsTool";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { Mission } from "../../data/struct/Mission";
import { SDTrialMission } from "../../data/server/SDTrialMission";
import { SDDrop } from "../../data/server/SDDrop";

let EVENT_UPDATE_LIST = 'EVENT_UPDATE_LIST';
/**
 * 任务-新兵试炼
 */
export class WndnewRecruits extends PrefabUIWnd {
    //点击天数按钮
    protected curClickIdx;
    ctrl: ScrollViewCellCtrl;

    public constructor() {
        super();
        this.fullScreen = true;
    }


    /**
     * 
     * @param idx 点击索引
     */
    public init(idx?: number): void {
        this.loadUIPrefab('newRecruits/newRecruits');
        this.curClickIdx = idx >= 0 ? idx : 0;
    }

    protected initPrefabUI(node: cc.Node): void {
        node.active = false;
        //通用上层
        CommonTop2Layer.init(node);
        newRecruitsTool.init();

        // //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        this.initLeftDayIcon();

        this.initAllRecReward();

        this.createView();


        this.initProgressBar();
        this.setTime();
        node.active = true;
    }

    /**
     * 活动倒计时
     */
    private setTime() {
        let timeNode = NodeUtils.getChildByName(this.prefabUINode, 'timeCountDown');
        let timeLb = timeNode.getComponent(cc.RichText);
        let isOpen = newRecruitsTool.isOpen(MyServer.sdPlayer);
        if (isOpen) {
            ITimer.frameLoop(10, timeNode, () => {
                let time = newRecruitsTool.timeRemain();
                let timedes = TimerUtils.getTimeDesc(time);
                let des = '<color=#4fff7d>' + timedes + '</c>' + LanguageUtils.getV(1304);
                if (time <= 0) {
                    timeNode.active = false;
                    ITimer.clearAll(timeNode);
                    this.close();
                    return;
                }
                timeLb.string = des;
            })

        }
    }

    /**
     * 顶部奖励列表
     */
    private initAllRecReward() {
        let dropID = newRecruitsTool.getMissionIDListByMissionTriaID(this.curClickIdx + 1).reward;
        let allRec_bg = NodeUtils.getChildByName(this.prefabUINode, 'allRec_bg');
        let inner_view_item = NodeUtils.getChildByName(this.prefabUINode, 'inner_view_item');
        let scroll_view_root = NodeUtils.getChildByName(allRec_bg, 'scroll_view_root');
        let content = NodeUtils.getChildByName(allRec_bg, 'content');
        let buttonRoot = NodeUtils.getChildByName(allRec_bg, 'btnRoot');
        content.removeAllChildren();

        //物品
        let viewConfig = { rowColSize: 1, cellDx: 20, paddingTopRatio: 0, autoInMiddle: false };
        RewardScrollViewShow.init(dropID, scroll_view_root, inner_view_item, this.getCellInComItem, viewConfig);
        let trialID = this.curClickIdx + 1;
        let isAllComp = newRecruitsTool.isAllComp(trialID);
        let recBtn = buttonRoot.children[1];
        let noneBtn = buttonRoot.children[0];
        noneBtn.active = isAllComp ? false : true;
        recBtn.active = isAllComp ? true : false;
        let recLb = recBtn.children[0].getComponent(cc.Label);
        let isRec = SDTrialMission.isRewardGetted(MyServer.sdPlayer, trialID);
        let setRecBtnReced = () => {
            recLb.string = LanguageUtils.getV(911);
            recBtn.gray = true;
        }
        if (isRec) {
            setRecBtnReced();
        } else {
            recLb.string = LanguageUtils.getV(603);
            Button.removeDefaultListener(recBtn);
            Button.addDefaultListener(recBtn, () => {
                IAsync.on(Proto.reqTrialMissionGetReward(trialID), this.prefabUINode, (code: number, drop: string) => {
                    if (code === 0) {
                        WndGetReward.open(drop);
                        Button.removeDefaultListener(recBtn);
                        setRecBtnReced();
                    }
                    return true;
                });
            })
        }


    }
    /**
    * 通用物品框
    * @param cell 
    */
    private getCellInComItem(cell: cc.Node): cc.Node {
        return cell.children[0];
    }

    /**
     * 左侧列表
     */
    private initLeftDayIcon() {
        let scroll_viewDayIcon = NodeUtils.getChildByName(this.prefabUINode, 'scroll_viewDayIcon');
        let dayIcon_btn = NodeUtils.getChildByName(scroll_viewDayIcon, 'dayIcon_btn');
        let content = NodeUtils.getChildByName(scroll_viewDayIcon, 'content');
        let data = newRecruitsTool.MissionTrialDt;
        let nodeArr: cc.Node[] = [];
        let posidx = -1;
        //更新按钮状态
        let updateBtn = (idx) => {
            for (let i = 0; i < nodeArr.length; ++i) {
                let curNode = nodeArr[i];
                let none = NodeUtils.getChildByName(curNode, 'none');
                let click = NodeUtils.getChildByName(curNode, 'click');
                let lock = NodeUtils.getChildByName(curNode, 'lock');
                let mask = NodeUtils.getChildByName(curNode, 'mask');
                let curDay = newRecruitsTool.getTimeDurDay();
                lock.active = curDay < i;
                mask.active = curDay < i;
                none.active = i != idx && !lock.active;
                click.active = i == idx && !lock.active;
            }
        }
        //创建列表
        for (let i = 0; i < data.length; ++i) {
            let newDayIon = NodeUtils.instantiate(dayIcon_btn);
            let lineNode = NodeUtils.getChildByName(newDayIon, 'line');
            let bigNum = NodeUtils.getChildByName(newDayIon, 'day_num');
            let smallNum = NodeUtils.getChildByName(newDayIon, 'dayNum');
            bigNum.getComponent(cc.Label).string = LanguageUtils.getV(data[i].desc);
            smallNum.getComponent(cc.Label).string = LanguageUtils.getV(data[i].name);
            newDayIon.parent = content;
            posidx = posidx * -1;
            newDayIon.x = posidx == 1 ? 30 : 0;
            lineNode.angle = posidx == 1 ? -30 : 30;
            lineNode.active = i >= data.length - 1 ? false : true;
            newDayIon.active = true;
            nodeArr.push(newDayIon);
            Button.addDefaultListener(newDayIon.getChildByName('clickNode'), () => {
                if (this.curClickIdx === i) {
                    return;
                }
                this.curClickIdx = i;
                IAsync.dispatch(EVENT_UPDATE_LIST);
                this.initAllRecReward();
                updateBtn(i)
            })
        }
        updateBtn(this.curClickIdx);
    }


    /**
     * 创建页面
     */
    private createView(): void {

        MissionCellOutUtils.init(this.prefabUINode, (view: cc.Node, ctrl: ScrollViewCellCtrl, updateCell: TSV_UpdateCell, list: CDMission[]) => {
            view.x = 68;
            view.y = -228;
            let updateList = () => {
                list.length = 0;
                let missionIDList = newRecruitsTool.getMissionIDListByMissionTriaID(this.curClickIdx + 1).missionId;
                for (let i = 0, len = missionIDList.length; i < len; i++) {
                    const config = CDMission.getData(missionIDList[i]);
                    if (config) {
                        list.push(config);
                    }
                }
                MissionUtils.sortMission(list);
                ctrl.resetCapacity(list.length);
                ctrl.updateAll();
            }
            updateList();
            IAsync.on(EVENT_UPDATE_LIST, this, () => {
                updateList();
            })
            IAsync.on(Mission.TOTAL_EVENT_ID, this, () => {
                updateList();
            })
        }, null, this);
    }

    /**顶部奖励进度条icon
     * 
     * @param missionDt 
     * @param node 
     */
    private updateIconSprite(missionDt: CDMission, node: cc.Node) {
        let dropID = missionDt.reward;
        const drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, dropID);

        //物品
        // RewardScrollViewShow.init(config.reward, outScrollViewCell, viewInItem, this.getCellInComItem, viewConfig);
        //  ComItemNodeUtils.updateInfo(itemType, itemID, node, null, 0, false, true, num);
        ComItemNodeUtils.updateClientDrop(node, drop, 0);
    }
    /**
   * 顶部进度条奖励
   */
    private initProgressBar() {
        let missionValueList = newRecruitsTool.getActiveData();
        if (missionValueList.length <= 0) {
            return;
        }
        let barBg = NodeUtils.getChildByName(this.prefabUINode, 'progress_bg')
        const bar = NodeUtils.getChildByName(barBg, 'progress_bar');
        let item = NodeUtils.getChildByName(barBg, 'item_prefab');
        let itemRoot = NodeUtils.getChildByName(barBg, 'itemRoot');
        let zhuanpan_quan_02 = NodeUtils.getChildByName(barBg, 'zhuanpan_quan_02');
        let topCurUseNum = NodeUtils.getChildByName(zhuanpan_quan_02, 'activity_count');
        for (let i = 0; i < missionValueList.length; ++i) {
            let newRewardItem = NodeUtils.instantiate(item);
            let activity_count = NodeUtils.getChildByName(newRewardItem, 'activity_count')
            let taskValue_1_2 = missionValueList[i].taskValue_1_2;
            activity_count.getComponent(cc.Label).string = taskValue_1_2.toString();

            //按钮状态->更新图标
            {
                const icon_bg = NodeUtils.getChildByName(newRewardItem, 'icon_bg');
                const click = NodeUtils.getChildByName(newRewardItem, 'click');
                const none = NodeUtils.getChildByName(icon_bg, 'none');
                const can = NodeUtils.getChildByName(icon_bg, 'can');
                const al = NodeUtils.getChildByName(icon_bg, 'al');
                Button.addDefaultListener(click, () => {
                    this.getReward(click, missionValueList[i].id);
                });
                this.updateIconSprite(missionValueList[i], none);


                const update = () => {
                    const curNum = MyServer.sdPlayer.getItemNum(missionValueList[i].taskValue_1_1);
                    const status = MyServer.sdPlayer.mission.getStatus(missionValueList[i].id);
                    /**是否已经获取 */
                    const isGeted = status && status.isGetReward === true;
                    /**是否可以获取 */
                    const isCanGet = curNum >= taskValue_1_2;
                    click.active = isCanGet && !isGeted;
                    can.active = isCanGet && !isGeted;
                    al.active = isGeted;
                    topCurUseNum.getComponent(cc.Label).string = curNum.toString();
                }
                update();
                IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), icon_bg, update);
            }
            newRewardItem.active = true;
            newRewardItem.parent = itemRoot;
            let width = barBg.width;
            let simplePos = width / missionValueList.length;
            newRewardItem.x = (i + 1) * simplePos;
        }
        //进度值
        {
            let updateBar = () => {
                const useNum = MyServer.sdPlayer.getItemNum(missionValueList[0].taskValue_1_1);
                if (missionValueList[missionValueList.length - 1].taskValue_1_2 < useNum) {
                    bar.width = bar.parent.width;
                    return;
                }
                for (let i = missionValueList.length - 1; i >= 0; i--) {
                    if (useNum >= missionValueList[i].taskValue_1_2) {
                        let r = 1;
                        if (i < missionValueList.length - 1) {
                            const rt = i + (useNum - missionValueList[i].taskValue_1_2) / (missionValueList[i + 1].taskValue_1_2 - missionValueList[i].taskValue_1_2);
                            r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        }
                        bar.width = bar.parent.width * r;
                        break;
                    }
                    if (i == 0 && useNum < missionValueList[i].taskValue_1_1) {
                        let r = 1;
                        const rt = i + (useNum - missionValueList[i].taskValue_1_2) / missionValueList[i].taskValue_1_2;
                        r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        bar.width = bar.parent.width * r;
                    }

                }
            };
            updateBar();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), bar, updateBar);
        }
    }

    /**
 * 获取奖励
 * @param missionID 
 */
    private getReward(node: cc.Node, missionID: number): void {
        IAsync.on(Proto.reqMissionGetReward(missionID), node, (code: number, drop: string) => {
            if (code > 0) {
                switch (code) {
                    case 1:
                        SuspendTip.add('不可重复领取奖励');
                        break;

                    case 2:
                        SuspendTip.add('任务未开启，领取奖励失败');
                        break;

                    case 3:
                        SuspendTip.add('任务未完成，领取奖励失败');
                        break;

                    default:
                        break;
                }
            }
            else if (code === 0) {
                //重新更新成长任务列表
                WndGetReward.open(drop);
            }
            return true;
        });
    }

}