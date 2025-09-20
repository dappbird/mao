import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDMission } from "../../../data/excel/CDMission";
import { CDMissionTrial } from "../../../data/excel/CDMissionTrial";
import { SDMission } from "../../../data/server/SDMission";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDTrialMission } from "../../../data/server/SDTrialMission";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new MissionHandler(app);
}


/**
 * 任务
 */
export class MissionHandler {
    constructor(private app: Application) {
    }



    /**
   * 更新任务活动状态
   * @param msg 
   * @param session 
   * @returns 
   */
    public async updateMissionActivity(msg: any, session: BackendSession) {
        const openList: number[] = msg.open_list;
        const closeList: number[] = msg.close_list;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const nowTime = ITimer.getServerTime();
            SDMission.updateTaskData(this.app, player, nowTime);
            SDMission.updateActivityOpenStatus(player, nowTime);
            return {
                c: 0
            };
        });
    }


    /**
    * 更新任务状态
    * @param msg 
    * @param session 
    * @returns 
    */
    public async updateStatus(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            SDMission.updateTaskData(this.app, player, ITimer.getServerTime());
            return {
                c: 0
            };
        });
    }


    /**
    * 获取奖励
    * @param msg 
    * @param session 
    * @returns 
    */
    public async getReward(msg: any, session: BackendSession) {
        const id: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const nowTime = ITimer.getServerTime();
            //先更新
            SDMission.updateTaskData(this.app, player, nowTime);

            const config = CDMission.getData(id);
            if (!config) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.MissionConfigNotFind,
                    i: id
                });
            }

            //不能重复领取
            if (SDMission.isRewardGetted(player, id)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,
                    i: id
                });
            }

            //任务未开启
            if (!SDMission.isMissionOpen(player, id, nowTime)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.MissionNotOpen,
                    i: id
                });
            }

            //任务未完成
            if (!SDMission.isMissionComplete(player, id, nowTime, false)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.MissionNotComplete,
                    i: id
                });
            }

            //领取奖励
            const dropInfo = SDMission.getMissionReward(player, config, nowTime);

            return {
                c: 0,
                drop: dropInfo
            };
        });
    }


    /**
   * 获取新兵试炼完成奖励
   * @param msg 
   * @param session 
   * @returns 
   */
    public async getTrialCompleteReward(msg: any, session: BackendSession) {

        const id: number = msg.id;
        
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

            const nowTime = ITimer.getServerTime();
            //先更新
            SDMission.updateTaskData(this.app, player, nowTime);

            const config = CDMissionTrial.getData(id);
            if (!config) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.MissionTrialConfigNotFind,
                    i: id
                });
            }

            //不能重复领取
            if (SDTrialMission.isRewardGetted(player, id)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.MissionTrialDoneRewardGetted,
                    i: id
                });
            }

            //任务没完成
            {
                const r = SDTrialMission.checkMissionAllComplete(player, config, nowTime);
                if (r !== 0) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.MissionNotComplete,
                        i: r
                    });
                }
            }

            //领取奖励
            const dropInfo = SDTrialMission.getMissionReward(player, config);

            return {
                c: 0,
                drop: dropInfo
            };
        });
    }
}