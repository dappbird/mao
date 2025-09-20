import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_ItemID } from "../../../data/defs/item/E_ItemID";
import { E_MissionEventType } from "../../../data/defs/mission/E_MissionEventType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { SDItem } from "../../../data/server/SDItem";
import { SDMission } from "../../../data/server/SDMission";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new WatchADHandler(app);
}


/**
 * 观看视频
 */
export class WatchADHandler {
    constructor(private app: Application) {
    }


    /**
    * 观看广告
    * @param msg 
    * @param session 
    * @returns 
    */
    public async watchAD(msg: any, session: BackendSession) {

        const startTime: number = msg.start_time;
        const endTime: number = msg.end_time || 0;
        const nowTime = ITimer.getServerTime();

        if (endTime > 0) {
            if (nowTime < endTime
                || endTime - startTime < E_TimeConfig.Second * 2) {
                return {
                    c: E_MsgCode.ParamError
                };
            }
        }

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

            if (endTime > 0) {

                if (player.watchAd.watchStartTime !== startTime) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ParamError
                    });
                }

                player.watchAd.watchStartTime = 0;
                player.watchAd.lastWatchEndTime = nowTime;
                SDItem.updateItemNum(player, E_ItemID.ADWach, 1, nowTime);
                SDMission.addSaveEventCount(player, E_MissionEventType.WatchAD, 1);
            }
            else {

                if (player.watchAd.lastWatchEndTime > 0 && nowTime - player.watchAd.lastWatchEndTime < 16) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ParamError
                    });
                }

                player.watchAd.watchStartTime = startTime;
            }

            return {
                c: 0
            };
        });
    }
}