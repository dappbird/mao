import { ITimer } from "../../api/timer/ITimer";
import { E_ItemID } from "../defs/item/E_ItemID";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { CDItem } from "../excel/CDItem";
import { CDUnitLv } from "../excel/CDUnitLv";
import { CEUnitLv } from "../excel_extend/CEUnitLv";
import { Player } from "../struct/Player";
import { SDHandBook } from "./SDHandBook";
import { SDMission } from "./SDMission";


/**
 * 数据-道具
 */
export abstract class SDItem {



    //client-export-end (客户端以下代码不导出)

    /**
     * 改变可叠加道具数值
     * @param player 
     * @param itemId 
     * @param updatev 
     * @param nowTime
     */
    public static updateItemNum(
        player: Player,
        itemId: number,
        updatev: number,
        nowTime: number
    ) {

        if (updatev === 0) {
            return;
        }

        const curItemNum = player.getItemNum(itemId) || 0;
        player.putItemNum(itemId, curItemNum + updatev);

        //图鉴
        if (updatev > 0) {
            const config = CDItem.getData(itemId);
            if (config) {
                SDHandBook.checkId(player, config.itemType, itemId);
            }
        }

        switch (itemId) {
            case E_ItemID.Exp:
                {
                    const oldLv = player.playerInfo.level;
                    const newLv = CEUnitLv.getExpLevel(curItemNum + updatev);
                    if (oldLv !== newLv) {
                        const nowTime = ITimer.getServerTime();
                        player.playerInfo.level = newLv;

                        //激活
                        for (let i = 0; i <= newLv; i++) {
                            const lvConfig = CDUnitLv.getData(newLv);
                            if (lvConfig
                                && lvConfig.activityTigger > 0
                                && 0 === player.activity.getConditionTrigger(lvConfig.activityTigger)) {
                                player.activity.putConditionTrigger(lvConfig.activityTigger, nowTime);
                            }
                        }
                        //失效
                        for (let i = newLv + 1; i <= oldLv; i++) {
                            const lvConfig = CDUnitLv.getData(newLv);
                            if (lvConfig
                                && lvConfig.activityTigger > 0) {
                                player.activity.putConditionTrigger(lvConfig.activityTigger, 0);
                            }
                        }
                    }
                }
                break;

            case E_ItemID.TrialActivity:
                SDMission.addSaveEventCount(player, E_MissionEventType.TRIAL_ACTIVITY, updatev);
                break;

            default:
                break;
        }

        if (updatev < 0) {
            switch (itemId) {
                case E_ItemID.Diamonds:
                    SDMission.addSaveEventCount(player, E_MissionEventType.COST_DIAMOND, -updatev);
                    break;

                case E_ItemID.Copper:
                    SDMission.addSaveEventCount(player, E_MissionEventType.COST_MONEY, -updatev);
                    break;

                default:
                    break;
            }
        }

    }
}