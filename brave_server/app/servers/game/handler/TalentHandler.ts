import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_ItemID } from "../../../data/defs/item/E_ItemID";
import { E_MissionEventType } from "../../../data/defs/mission/E_MissionEventType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { SDItem } from "../../../data/server/SDItem";
import { SDMission } from "../../../data/server/SDMission";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDTalent } from "../../../data/server/SDTalent";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new TalentHandler(app);
}


/**
 * 天赋
 */
export class TalentHandler {
    constructor(private app: Application) {
    }


    /**
    * 重置
    * @param msg 
    * @param session 
    * @returns 
    */
    public async reset(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            
            const costItemID = E_ItemID.Diamonds;
            const costItemNum = SDTalent.getResetTalentCost(player);
            const have = player.getItemNum(costItemID);

            if (costItemNum > have) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,   //道具不足
                    i: costItemID,
                    need: costItemNum,
                    have: have
                });
            }

            SDTalent.update(this.app, player);

            //重置
            const talent = player.talent;
            talent.usePointCount = 0;
            talent.clearTalentLevelMap();

            //扣除道具
            const nowTime = ITimer.getServerTime();
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);

            return {
                c: 0
            };
        });
    }


    /**
     * 激活
     * @param msg 
     * @param session 
     * @returns 
     */
    public async activate(msg: any, session: BackendSession) {
        const talentID = msg.id || 0;
        
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            const c = SDTalent.isCanActivate(player, talentID);
            if (c !== 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: c,
                    i: talentID
                });
            }

            //开始激活
            SDTalent.update(this.app, player);
            player.talent.usePointCount += SDTalent.getTalentLevelUpCost(player, talentID);
            player.talent.putTalentLevel(talentID, 1);
            SDMission.addSaveEventCount(player, E_MissionEventType.LearanTalentTime, 1);

            return {
                c: 0,
                i: talentID
            };
        });
    }


    /**
    * 升级
    * @param msg 
    * @param session 
    * @returns 
    */
    public async levelup(msg: any, session: BackendSession) {
        const talentID = msg.id || 0;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            const c = SDTalent.isCanLevelUp(player, talentID);
            if (c !== 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: c,
                    i: talentID
                });
            }

            //升级
            SDTalent.update(this.app, player);
            player.talent.usePointCount += SDTalent.getTalentLevelUpCost(player, talentID);

            const lv = player.talent.getTalentLevel(talentID) + 1;
            player.talent.putTalentLevel(talentID, lv);
            SDMission.addSaveEventCount(player, E_MissionEventType.LearanTalentTime, 1);

            return {
                c: 0,
                i: talentID,
                level: lv
            };
        });
    }
}