import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_LordGlobal } from "../../../data/defs/lord/E_LordGlobal";
import { E_MissionEventType } from "../../../data/defs/mission/E_MissionEventType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { E_TrainPos } from "../../../data/defs/train/E_TrainPos";
import { CDLordGlobal } from "../../../data/excel/CDLordGlobal";
import { CDLordTraining } from "../../../data/excel/CDLordTraining";
import { SDItem } from "../../../data/server/SDItem";
import { SDMission } from "../../../data/server/SDMission";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDTrain } from "../../../data/server/SDTrain";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new TrainHandler(app);
}


/**
 * 训练
 */
export class TrainHandler {
    constructor(private app: Application) {
    }


    /**
    * 训练
    * @param msg 
    * @param session 
    * @returns 
    */
    public async train(msg: any, session: BackendSession) {
        const times: number = msg.times;
        const pos: number = msg.pos;
        if ((times !== 1 && times !== 10)
            || pos < 0
            || pos >= E_TrainPos.EnumCount) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.ParamError,
                times: times
            });
        }

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const train = player.train;
            const posLevel = train.getLevel(pos);
            const targetLevel = SDTrain.getMaxLevel(posLevel, times);

            //已是最高等级
            if (posLevel >= targetLevel) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1
                });
            }

            const config = CDLordTraining.getData(targetLevel - 1); //以最高等级前一级为准

            //等级限制
            if (config.reqLv > 0 && player.playerInfo.level < config.reqLv) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PlayerLevelUnFit,
                    i: config.reqLv
                });
            }

            const needItems = SDTrain.getLevelupNeedItem(posLevel, targetLevel);
            const ks = needItems.getKeys();
            const vs = needItems.getValues();
            for (let i = 0, len = ks.length; i < len; i++) {
                const have = player.getItemNum(ks[i]);
                if (have < vs[i]) {
                    //道具不足
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemNotEnough,
                        i: ks[i],
                        need: vs[i],
                        have: have
                    });
                }
            }

            const nowTime = ITimer.getServerTime();

            //成功，设置等级，消耗道具
            train.putLevel(pos, targetLevel);
            for (let i = 0, len = ks.length; i < len; i++) {
                SDItem.updateItemNum(player, ks[i], -vs[i], nowTime);
            }

            //统计
            SDMission.addSaveEventCount(player, E_MissionEventType.TRAIN, times);

            return {
                c: 0,
                pos: pos,
                old_level: posLevel,
                new_level: targetLevel
            };
        });
    }


    /**
     * 训练共鸣
     * @param msg 
     * @param session 
     * @returns 
     */
    public async resonate(msg: any, session: BackendSession) {
        //
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const train = player.train;
            const oldLevel = train.resonate;
            const minv = SDTrain.getCurResonateProcess(train);
            const rv = CDLordGlobal.getData(E_LordGlobal.ResonateLevel).value || 10;
            const newLevel = Math.floor(minv / rv);
            train.resonate = newLevel;

            return {
                c: 0,
                old_level: oldLevel,
                new_level: newLevel
            };
        });
    }
}