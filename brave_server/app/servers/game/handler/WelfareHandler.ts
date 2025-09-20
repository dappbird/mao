import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { TimerUtils } from "../../../api/timer/TimerUtils";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDWelfareSign } from "../../../data/server/SDWelfareSign";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new WelfareHandler(app);
}


/**
 * 福利
 */
export class WelfareHandler {
    constructor(private app: Application) {
    }


    /**
    * 签到
    * @param msg 
    * @param session 
    * @returns 
    */
    public async signIn(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const sign = player.welfare.signIn;
            const nowTime = ITimer.getServerTime();
            const zt = TimerUtils.getDayZeroTime(nowTime);

            //等级限制
            if (sign.signDay > 0) {
                if (sign.lastSignTime >= zt) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: 1        //一天只能签到一次
                    });
                }
            }

            //给奖励
            const drop = SDWelfareSign.getServerDrop(player);
            const dropInfo = SDDrop.giveDropToPlayer(player, drop);

            //记录
            sign.signDay++;
            sign.lastSignTime = zt;

            return {
                c: 0,
                drop: dropInfo
            };
        });
    }
}