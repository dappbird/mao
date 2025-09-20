import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_RandomEventType } from "../../data/defs/random_event/E_RandomEventType";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDMission } from "../../data/server/SDMission";
import { SDRandomEvent } from "../../data/server/SDRandomEvent";
import { Player } from "../../data/struct/Player";
import { RandomEventItem } from "../../data/struct/RandomEventItem";
import { ColorUtils } from "../../utils/ColorUtils";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";

/**委托任务工具类 */
export abstract class DelegatesTool {
    /**获取ID */
    public static getRandomEventItem(): RandomEventItem[] {
        let out: RandomEventItem[] = [];
        let data = SDRandomEvent.getEventListByType(MyServer.sdPlayer, E_RandomEventType.Task, out);
        if (data.length > 0) {
            return data;
        }

        return null;;
    }

    /**获取任务进度文本*/
    public static getReqContent(sdp: Player, missionID: number) {
        const progress: number[] = [];
        const nowTime = ITimer.getServerTime();
        let data = CDMission.getData(missionID);
        SDMission.getMissionProgress(sdp, data, nowTime, progress);
        let maxNum = StringUtils.getBigNumberShow(progress[1]) + '';
        let iscomp = SDMission.isMissionComplete(sdp, missionID, nowTime);
        let curNum = StringUtils.getBigNumberShow(progress[0]) + '';
        if (iscomp) {
            curNum = ColorUtils.addRichTextColor(curNum, cc.Color.GREEN);
        } else {
            curNum = ColorUtils.addRichTextColor(curNum, cc.Color.RED);
        }
        let content = curNum + '/' + maxNum;
        return content;
    }

    /**获取任务进度文本*/
    public static initRewardList(drop: SDDrop, itemPrefab: cc.Node, scrollRoot: cc.Node) {
        //生成列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < drop.getDropCount()) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };
        const updateCell = (type: number, inIdx: number, cell: cc.Node, idx) => {
            ComItemNodeUtils.updateClientDrop(cell, drop, inIdx);
        };
        const innerViewConfig: ScrollViewConfiguration = { autoInMiddle: true };
        const ctrl = ScrollViewUtils.createCells(scrollRoot, itemPrefab, getCellTypeID, updateCell, false, innerViewConfig);
        ctrl.resetCapacity(drop.getDropCount());
    }
}