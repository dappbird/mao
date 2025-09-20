import { IAsync } from "../../api/event/IAsync";
import { SortUtils } from "../../api/math/SortUtils";
import { ScrollViewCellCtrl, TSV_UpdateCell } from "../../api/nodes/utils/ScrollViewUtils";
import { TouchEventCtrl } from "../../api/nodes/utils/TouchEventCtrl";
import { HashMap } from "../../api/struct/HashMap";
import { ITimer } from "../../api/timer/ITimer";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { E_MissionType } from "../../data/defs/mission/E_MissionType";
import { CDMission } from "../../data/excel/CDMission";
import { CEMission } from "../../data/excel_extend/CEMission";
import { MyServer } from "../../data/MyServer";
import { SDActivity } from "../../data/server/SDActivity";
import { SDMission } from "../../data/server/SDMission";
import { Mission } from "../../data/struct/Mission";
import { Player } from "../../data/struct/Player";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndJumpTo } from "../utils/WndJumpTo";


/**
 * 任务工具
 */
export abstract class MissionUtils {



    /**
     * 更新列表
     * @param viewNode 
     * @param viewCtrl 
     * @param updateCell 
     * @param missionList 
     * @param updateMissionList 
     */
    public static updateGroupList(
        viewNode: cc.Node,
        viewCtrl: ScrollViewCellCtrl,
        updateCell: TSV_UpdateCell,
        missionList: CDMission[],
        updateMissionList: Function
    ): void {

        let lastUpdateTime = ITimer.getClientTime();
        this.doingUpdateGroupList1(viewCtrl, updateCell, missionList, updateMissionList);

        //循环，简单化
        ITimer.frameLoop(5, viewNode, () => {
            if (!viewNode.activeInHierarchy) {
                return;
            }
            //有玩家操作的时候不更新
            if (TouchEventCtrl.inTouching) {
                return;
            }

            const nowTime = ITimer.getClientTime();
            if (nowTime < lastUpdateTime + E_TimeConfig.Second) {
                return;
            }

            lastUpdateTime = nowTime;
            this.doingUpdateGroupList1(viewCtrl, updateCell, missionList, updateMissionList);
        });

        //有更新马上刷新
        IAsync.on(Mission.TOTAL_EVENT_ID, viewNode, () => {
            lastUpdateTime = ITimer.getClientTime();
            this.doingUpdateGroupList1(viewCtrl, updateCell, missionList, updateMissionList);
        });
    }

    /**旧列表 */
    private static oldMissionList = [];

    /**
     * 更新列表
     * @param viewCtrl 
     * @param updateCell 
     * @param missionList 
     * @param updateMissionList 
     */
    private static doingUpdateGroupList1(
        viewCtrl: ScrollViewCellCtrl,
        updateCell: TSV_UpdateCell,
        missionList: CDMission[],
        updateMissionList?: Function
    ): void {

        //拷贝数据做比对
        const oldList = this.oldMissionList;
        {
            oldList.length = missionList.length;
            for (let i = missionList.length - 1; i >= 0; i--) {
                oldList[i] = missionList[i];
            }
        }

        missionList.length = 0;
        if (updateMissionList) {
            updateMissionList(missionList);
        }
        MissionUtils.sortMission(missionList);

        //根据不同比对更新
        const reset = oldList.length !== missionList.length;
        if (!reset) {
            for (let i = 0, len = missionList.length; i < len; i++) {
                if (oldList[i] === missionList[i]) {
                    continue;
                }
                const cell = viewCtrl.getCell(1, i);
                if (!cell) {
                    continue;
                }
                updateCell(1, i, cell);
            }
        }

        if (reset) {
            viewCtrl.resetCapacity(missionList.length);
        }
    }


    /**
     * 收集任务列表
     * @param missionList 
     * @param missionType 
     * @param missionGroup 
     * @param selType  0-默认，1-成就规则
     * @returns 
     */
    public static doingUpdateGroupList2(
        missionList: CDMission[],
        missionType: E_MissionType,
        missionGroup: E_MissionGroup,
        selType: number,
    ): void {

        const player = MyServer.sdPlayer;
        const nowTime = ITimer.getFrameTime();

        //是否是成就规则
        switch (selType) {
            case 1:
                {
                    const orderMissionMap = CEMission.getOrderMap(missionType, missionGroup);
                    if (!orderMissionMap) {
                        return;
                    }

                    const groupMissionList = orderMissionMap.getValues();
                    if (groupMissionList.length === 0) {
                        return;
                    }

                    //根据order2依次校验任务状态，获取当前状态 == 可领取 or 未完成 的任务进行显示
                    for (let listIdx = 0, listLen = groupMissionList.length; listIdx < listLen; listIdx++) {
                        const order2List = groupMissionList[listIdx];
                        let unCompleteMission: CDMission = null;        //同order下未完成的任务

                        for (let order2Idx = 0, len2 = order2List.length; order2Idx < len2; order2Idx++) {
                            const mission = order2List[order2Idx];
                            if (!SDMission.isMissionOpen(player, mission, nowTime)) {
                                continue;
                            }

                            //order相同的只显示一个任务，获取所有order相同的任务
                            const rewarded = SDMission.isRewardGetted(player, mission.id);
                            const complete = SDMission.isMissionComplete(player, mission, nowTime, false);

                            //如果所有任务均已完成，则显示最后一个任务，状态为已完成
                            if ((complete && !rewarded) || order2Idx === len2 - 1) {
                                unCompleteMission = null;       //清除备选，防止两个同时存在
                                missionList.push(mission);
                                break;
                            }

                            //备选，有可领取的还是要优先
                            if (!complete && !unCompleteMission) {
                                unCompleteMission = mission;
                            }
                        }

                        //备选入围
                        if (unCompleteMission) {
                            missionList.push(unCompleteMission);
                        }
                    }
                }
                break;

            default:
                {
                    const map = CEMission.groupMission.get(missionType);
                    if (!map) {
                        return;
                    }
                    const list = map.get(missionGroup);
                    if (!list) {
                        return;
                    }

                    for (let i = 0, len = list.length; i < len; i++) {
                        /**活动时间开启才需要显示(针对在线奖励) */
                        let activityID = list[i].activityID;
                        //if (activityID > 0) {
                        let isOpen = activityID <= 0 ? true : SDActivity.isOpen(MyServer.sdPlayer, activityID);
                        if (isOpen) {
                            //不能跳转不显示
                            let jumpId = list[i].jumpID;
                            if (jumpId > 0) {
                                let isCanJump = WndJumpTo.modelisUnlock(jumpId);
                                if (isCanJump) {
                                    missionList.push(list[i]);
                                }
                                continue;
                            }
                            missionList.push(list[i]);
                        }
                        // } else {
                        //     missionList.push(list[i]);
                        // }


                    }
                }
                break;
        }
    }


    /**完成组 */
    private static missionCompleteMap = new HashMap<number, boolean>();



    /**
     * 任务排序
     * @param list 
     * @param nowFrameTime 
     */
    public static sortMission(
        list: CDMission[],
        nowFrameTime = ITimer.getFrameTime()
    ): void {

        const player = MyServer.sdPlayer;
        const cm = this.missionCompleteMap;
        cm.clear();

        for (let i = list.length - 1; i >= 0; i--) {
            if (SDMission.isMissionComplete(player, list[i], nowFrameTime)) {
                cm.put(list[i].id, true);
            }
        }

        SortUtils.quickSort(list, this.missionSortCmp);
    }


    /**
     * 任务排序函数  //任务排序：完成状态（完成可领取>未完成>完成已领取）> mission.order> mission.order2
     * @param m1 
     * @param m2 
     * @returns 
     */
    private static missionSortCmp(m1: CDMission, m2: CDMission): number {

        const player = MyServer.sdPlayer;
        const c1 = MissionUtils.missionCompleteMap.get(m1.id);
        const c2 = MissionUtils.missionCompleteMap.get(m2.id);

        if (c1 === c2) {
            const get1 = SDMission.isRewardGetted(player, m1.id);
            const get2 = SDMission.isRewardGetted(player, m2.id);
            if (get1 === get2) {
                if (m1.order !== m2.order) {
                    return m1.order - m2.order;
                }
                if (m1.order2 !== m2.order2) {
                    return m1.order2 - m2.order2;
                }
                return m1.id - m2.id;
            }
            else {
                return get1 ? 1 : -1;
            }
        }
        else {
            if (c1) {
                const get1 = SDMission.isRewardGetted(player, m1.id);
                return get1 ? 1 : -1;
            }
            else {
                const get2 = SDMission.isRewardGetted(player, m2.id);
                return get2 ? -1 : 1;
            }
        }
    }


    /**
     * 获取任务描述
     * @param player 
     * @param mission
     */
    public static getMisssionDesc(player: Player, mission: number | CDMission): string {
        if (!(mission instanceof CDMission)) {
            mission = CDMission.getData(mission);
        }
        if (!mission) {
            return '';
        }
        const src = LanguageUtils.getV(mission.dec);

        //TODO

        return src;
    }
}