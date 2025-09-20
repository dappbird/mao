import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { TimerUtils } from "../../../api/timer/TimerUtils";
import { DBInfo } from "../../../data/database/DBInfo";
import { DBUtils } from "../../../data/database/DBUtils";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDStage } from "../../../data/excel/CDStage";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDTrainTower } from "../../../data/server/SDTrialTower";
import { Player } from "../../../data/struct/Player";
import { PlayerSnapshot } from "../../../data/struct/PlayerSnapshot";
import { TrialTowerSnapshotClient } from "../../../data/struct/TrialTowerSnapshotClient";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new TrialTowerHandler(app);
}


/**
 * 试练塔
 */
export class TrialTowerHandler {
    constructor(private app: Application) {
    }


    /**
     * 更新
     * @param msg 
     * @param session 
     * @returns 
     */
    public async update(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            if (SDTrainTower.update(player)) {
                SDTrainTower.refreshBuff(player, false);
            }

            await SDTrainTower.updateRankSet(this.app, session, player);

            return {
                c: 0
            };
        });
    }


    /**
    * 刷新buff
    * @param msg 
    * @param session 
    * @returns 
    */
    public async refreshBuff(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const r = SDTrainTower.refreshBuff(player, !SDTrainTower.update(player));
            if (0 !== r) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: r
                });
            }
            return {
                c: 0
            };
        });
    }


    /**
    * 获取每日奖励
    * @param msg 
    * @param session 
    * @returns 
    */
    public async getDailyReward(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            if (SDTrainTower.update(player)) {
                SDTrainTower.refreshBuff(player, false);
            }

            if (player.trialTower.stageId === 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1    //试练塔未开启
                });
            }

            const config = CDStage.getData(player.trialTower.stageId);
            if (!config) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.StageConfigNotFind //关卡配置找不到了
                });
            }

            if (0 === config.preStage) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2    //第一关都还没过
                });
            }

            const now = ITimer.getServerTime();
            const lt = TimerUtils.getDayZeroTime(player.trialTower.dailyRewardGetTime);
            const ct = TimerUtils.getDayZeroTime(now);
            if (lt >= ct) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 3    //已领取
                });
            }

            player.trialTower.dailyRewardGetTime = now;

            const pre = CDStage.getData(config.preStage);
            const dropInfo = SDDrop.givePlayerDefaultDrop(player, pre.cleanReward);

            return {
                c: 0,       //正常领取奖励返还
                drop: dropInfo
            };
        });
    }


    /**
     * 获取排行榜名次
     * @param msg 
     * @param session 
     * @returns 
     */
    public async rank(msg: any, session: BackendSession) {

        return await SDPlayer.lockSelfProcess(this.app, session, async (myplayer: Player) => {
            
            const needSelfIndex = msg.self === 1 || msg.self === true; //需要知道自己的排名信息
            const needCount = msg.count === 1 || msg.count === true;

            const startIndex: number = msg.startIndex;
            const endIndex: number = msg.endIndex;

            const rankName = SDTrainTower.RankName;
            const serverId = myplayer.server.serverId;

            const infos = await this.app.rpc.data.RedisUtils.zrevrange(session, serverId, rankName, startIndex, endIndex, true);

            const list: string[] = [];
            const r = {
                c: 0,
                startIndex: startIndex,
                endIndex: endIndex,
                index: -1,
                count: 0,
                list: list
            };

            if (needSelfIndex) {
                const selfIdx = await this.app.rpc.data.RedisUtils.zrevrank(session, serverId, rankName, session.uid);
                r.index = selfIdx >= SDTrainTower.RankCount ? -1 : selfIdx;
            }

            if (needCount) {
                r.count = await this.app.rpc.data.RedisUtils.zcard(session, serverId, rankName);
                if (r.count > SDTrainTower.RankCount) {
                    r.count = SDTrainTower.RankCount;
                }
            }

            const loadData = DBInfo.create();
            const clientSnapshot = TrialTowerSnapshotClient.create();
            const playerSnapshot = PlayerSnapshot.create();

            for (let i = 0, len = infos.length; i < len; i += 2) {
                const playerId = Number(infos[i]);
                const score = Number(infos[i + 1]);

                loadData.dbJsonData = null;           //故意置空来加载信息
                loadData.init(E_DBType.PlayerSnapshot, playerId);

                await DBUtils.load(this.app, session, loadData);
                playerSnapshot.parse(loadData.dbJsonData)

                clientSnapshot.player.parse(playerSnapshot);
                clientSnapshot.stageIndex = SDTrainTower.getStageIndexByScore(score);
                list.push(clientSnapshot.stringify(true));
            }

            playerSnapshot.destroy();
            clientSnapshot.destroy();
            loadData.destroy();

            return r;
        });
    }
}