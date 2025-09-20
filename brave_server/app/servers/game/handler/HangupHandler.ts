import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_DropFromType } from "../../../data/defs/item/E_DropFromType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDStage } from "../../../data/excel/CDStage";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDHandUp } from "../../../data/server/SDHangUp";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDStage } from "../../../data/server/SDStage";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new HangupHandler(app);
}


/**
 * 挂机
 */
export class HangupHandler {
    constructor(private app: Application) {
    }


    /**
    * 设置主线关卡
    * @param msg 
    * @param session 
    * @returns 
    */
    public async mainStage(msg: any, session: BackendSession) {
        const stageId: number = msg.id;
        const config = CDStage.getData(stageId);
        if (!config) {
            return {
                c: E_MsgCode.StageConfigNotFind,
                i: stageId
            };
        }

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            if (!SDStage.isCanHangeup(player, stageId)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,
                    i: stageId,
                });
            }

            const bs = player.battleStage;
            bs.battleStageId = stageId;
            bs.killed = 0;

            return {
                c: 0,
                i: stageId
            };
        });
    }


    /**
     * 设置挂机关卡
     * @param msg 
     * @param session 
     * @returns 
     */
    public async hangupStage(msg: any, session: BackendSession) {
        const stageId: number = msg.id;
        const config = CDStage.getData(stageId);
        if (!config) {
            return {
                c: E_MsgCode.StageConfigNotFind,
                i: stageId
            };
        }

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            if (!SDStage.isCanHangeup(player, stageId)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,
                    i: stageId,
                });
            }

            const bs = player.battleStage;
            bs.hangUpStageId = stageId;

            return {
                c: 0,
                i: stageId
            };
        });
    }


    /**
     * 挂机奖励
     * @param msg 
     * @param session 
     * @returns 
     */
    public async getHangUpReward(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const bs = player.battleStage;
            const stageConfig = CDStage.getData(bs.hangUpStageId);
            if (!stageConfig) {
                return {
                    c: E_MsgCode.StageConfigNotFind,
                    i: bs.hangUpStageId
                };
            }

            const nowTime = ITimer.getServerTime();
            SDHandUp.updateHangUpReward(player, nowTime);

            const drop = SDDrop.create();
            drop.addFromDropContent(player, bs.hangUpReward);
            const dropInfo = SDDrop.giveDropToPlayer(player, drop, E_DropFromType.Hangup);

            bs.hangUpRewardLastGetTime = nowTime;
            bs.hangUpRewardUpdateTime = nowTime;
            bs.hangUpConfigId = 0;
            bs.clearHangUpDropCountMap();
            bs.hangUpReward.resetProperty();
            SDHandUp.updateHangUpReward(player, nowTime);

            return {
                c: 0,
                drop: dropInfo
            };
        });
    }


    /**
     * 更新挂机奖励
     * @param msg 
     * @param session 
     * @returns 
     */
    public async updateHangUpReward(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const bs = player.battleStage;
            const stageConfig = CDStage.getData(bs.hangUpStageId);
            if (!stageConfig) {
                return {
                    c: E_MsgCode.StageConfigNotFind,
                    i: bs.hangUpStageId
                };
            }

            SDHandUp.updateHangUpReward(player);

            return {
                c: 0
            };
        });
    }
}