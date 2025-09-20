import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_ChatChannel } from "../../../data/defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../../../data/defs/chat/E_ChatParamNum";
import { E_ChatSenderType } from "../../../data/defs/chat/E_ChatSenderType";
import { E_MissionEventType } from "../../../data/defs/mission/E_MissionEventType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDItem } from "../../../data/excel/CDItem";
import { CDLordPraySkill } from "../../../data/excel/CDLordPraySkill";
import { CDLordPraySkillLv } from "../../../data/excel/CDLordPraySkillLv";
import { CHAT_RETURN_MSG_FLAG, SDChat } from "../../../data/server/SDChat";
import { SDFuction } from "../../../data/server/SDFuction";
import { SDItem } from "../../../data/server/SDItem";
import { SDMission } from "../../../data/server/SDMission";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new PrayHandler(app);
}


/**
 * 祝福
 */
export class PrayHandler {
    constructor(private app: Application) {
    }



    /**
     * 升级祝福
     * @param msg 
     * @param session 
     * @returns 
     */
    public async levelup(msg: any, session: BackendSession) {
        const id: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            const lv = player.getPrayLevel(id);
            const config = CDLordPraySkill.getData(id);
            const lvConfig = CDLordPraySkillLv.getData(id * 100 + lv);

            //最高级
            if (config.maxLv <= lv) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1
                });
            }

            //未达到开启条件
            if (!SDFuction.isUnlock(player, lvConfig.reqUnlockid)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2
                    // info: SDFuction.getFunctionUnlockString(player, config.reqUnlockid)
                });
            }

            const costItemNum = lvConfig.costNum;
            const costItemID = lvConfig.costItem;
            const itemConfig = CDItem.getData(costItemID);
            if (!itemConfig) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemConfigNotFind,
                    i: costItemID,
                });
            }

            const count = player.getItemNum(costItemID);

            //道具不足
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            //扣除道具
            const nowTime = ITimer.getServerTime();
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            player.putPrayLevel(id, lv + 1);

            //专精等级提升通知
            let chatMsgStrv: string = null;
            {
                const chatMsg = await SDChat.getDefChatMessage(this.app, session, nowTime, E_ChatChannel.System, E_ChatSenderType.PlayerPrayLevelUp, player);
                chatMsg.putParamNum(E_ChatParamNum.PrayId, id);
                chatMsg.putParamNum(E_ChatParamNum.PrayOldLevel, lv);
                chatMsg.putParamNum(E_ChatParamNum.PrayNewLevel, lv + 1);
                chatMsg.putParamNum(E_ChatParamNum.ContentId, 2118);
                chatMsgStrv = chatMsg.stringify(true);
                chatMsg.destroy();
            }

            const msgReturn =
            {
                c: 0,
                id: id,
                level: lv + 1
            };

            if (chatMsgStrv) {
                msgReturn[CHAT_RETURN_MSG_FLAG] = chatMsgStrv;
            }

            //任务统计
            SDMission.addSaveEventCount(player, E_MissionEventType.PrayLevelUpCount, 1);

            return msgReturn;
        });
    }
}