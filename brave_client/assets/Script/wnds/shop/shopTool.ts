import { ITimer } from "../../api/timer/ITimer";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import { CDMission } from "../../data/excel/CDMission";
import { CDShop } from "../../data/excel/CDShop";
import { MyServer } from "../../data/MyServer";
import { SDActivity } from "../../data/server/SDActivity";
import { SDMission } from "../../data/server/SDMission";
import { SDShop } from "../../data/server/SDShop";
import { Player } from "../../data/struct/Player";
import { RandomEventItem } from "../../data/struct/RandomEventItem";
import { ColorUtils } from "../../utils/ColorUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { E_SHOP_TYPE } from "./WndShop";

export abstract class shopTool {

    /**神秘商人倒计时 */
    public static getMysteryRemainTime(RandomEven: RandomEventItem): number {
        if (!RandomEven) {
            return 0;
        }
        let endTimeTime = RandomEven.endTime;
        if (endTimeTime <= 0) {
            return 0;
        }
        let remainTime = endTimeTime - ITimer.getServerTime();
        return (remainTime);
    }

    /**神秘商人活动ID */
    public static getMysteryActivityID(): number {
        let activeID = CDShop.getData(E_ShopId.Mystery).activityType;
        if (!activeID || activeID == 0) {
            return 0;
        }
        return activeID;

    }

    /**获取任务进度文本*/
    public static getReqContent(sdp: Player, missionID: number) {
        const progress: number[] = [];
        const nowTime = ITimer.getServerTime();
        let data = CDMission.getData(missionID);
        SDMission.getMissionProgress(sdp, data, nowTime, progress);
        let maxNum = progress[1] + '';
        let iscomp = SDMission.isMissionComplete(sdp, missionID, nowTime);
        let curNum = progress[0] + '';
        let mainDes = data.name;
        let taskName = LanguageUtils.getV(mainDes);
        if (iscomp) {
            curNum = ColorUtils.addRichTextColor(curNum, cc.Color.GREEN);
        } else {
            curNum = ColorUtils.addRichTextColor(curNum, cc.Color.RED);
        }
        let content = taskName + curNum + '/' + maxNum;
        return content;
    }

    /**是否可以刷新商店 */
    public static isRefreshShop(shopID: E_ShopId) {
        const nowTime = ITimer.getServerTime();
        let isCostItem = SDShop.canRefreshCost(MyServer.sdPlayer, shopID, true);
        let isFreeFresh = SDShop.canRefreshFree(MyServer.sdPlayer, shopID, nowTime);
        if (isFreeFresh || isCostItem) {
            return true
        }
        return false;
    }

}