import { Application, FrontendOrBackendSession } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { E_BattleReportType } from "../defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { E_BattleAttr } from "../defs/server_fight/E_BattleAttr";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { E_StageGlobal } from "../defs/stage/E_StageGlobal";
import { CDStage } from "../excel/CDStage";
import { CDStageGlobal } from "../excel/CDStageGlobal";
import { CEStage } from "../excel_extend/CEStage";
import { BattleReport } from "../struct/BattleReport";
import { Player } from "../struct/Player";
import { TrialTower } from "../struct/TrialTower";
import { SDBattle } from "./SDBattle";
import { SDDrop } from "./SDDrop";
import { SDMission } from "./SDMission";
import { SDServer } from "./SDServer";


/**
 * 数据-试练塔
 */
export abstract class SDTrainTower {


    /**
     * 下次需要请求更新的时间
     * @param player 
     */
    public static nextUpdateTime(player: Player): number {
        const nextDay = TimerUtils.getDayZeroTime(ITimer.getServerTime() + E_TimeConfig.Day);
        return nextDay;
    }


    /**
     * 免费刷新次数上限
     * @param player 
     */
    public static getBuffRefreshFreeMax(player: Player): number {
        const config = CDStageGlobal.getData(E_StageGlobal.TrainTowerRefreshFree);
        if (config) {
            return config.value;
        }
        return 0;
    }


    /**
     * 广告刷新次数上限
     * @param player 
     */
    public static getBuffRefreshADMax(player: Player): number {
        const config = CDStageGlobal.getData(E_StageGlobal.TrainTowerMaxRefresh);
        if (config) {
            return config.value - this.getBuffRefreshFreeMax(player);
        }
        return 0;
    }


    /**
     * 是否跨天
     * @param player 
     * @returns 
     */
    public static isSkipDay(player: Player): boolean {
        if (player.trialTower.stageId !== 0) {
            const d1 = TimerUtils.getDayZeroTime(player.trialTower.buff.refreshTime);
            const d2 = TimerUtils.getDayZeroTime(ITimer.getServerTime());
            if (d1 < d2) {
                return true;
            }
        }
        return false;
    }


    /**
     * 当前层数
     * @param stageId 
     */
    public static getStageIndex(stageId: number): number {
        const ks = CEStage.trialTowerStage.getKeys();
        const idx = ks.indexOf(stageId);
        return idx >= 0 ? idx : 0;
    }


    /**
     * 每日奖励是否有效
     * @param player 
     * @returns 
     */
    public static isDailyBoxEnable(player: Player): boolean {
        if (player.trialTower.stageId !== 0) {
            const d1 = TimerUtils.getDayZeroTime(player.trialTower.dailyRewardGetTime);
            const d2 = TimerUtils.getDayZeroTime(ITimer.getServerTime());
            if (d1 < d2) {
                return true;
            }
        }
        return false;
    }



    //client-export-end (客户端以下代码不导出)


    /**排行榜长度 */
    public static readonly RankCount = 100;
    /**排行榜名字 */
    public static readonly RankName = 'TrialTowerRank';
    /**分数割分12位, 1年=365*24*60*60*1000=31536000000毫秒 11位*/
    private static readonly SCORE_SPLIT = 10000 * 10000 * 10000; //12位


    /**
     * 初始化
     * @param app 
     * @param session 
     * @param player 
     */
    public static async createInit(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        player.trialTower.reachTime = ITimer.getServerTime();
        player.trialTower.stageId = CEStage.trialTowerStage.getKeys()[0]; //TODO 需要开启的时候才能赋值
        this.refreshBuff(player, false);
        await this.updateRankSet(app, session, player);
    }


    /**
     * 登录
     * @param app 
     * @param session 
     * @param player 
     */
    public static async processLogin(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        let needSave = true;
        if (!player.trialTower) {
            (player as any)._trialTower = TrialTower.create();
            this.createInit(app, session, player);
            needSave = false;
        }
        if (this.update(player)) {
            this.refreshBuff(player, false);
        }
        if (needSave) {
            await this.updateRankSet(app, session, player);
        }
    }


    /**
     * 更新
     * @param player 
     */
    public static update(player: Player): boolean {
        const skipDay = this.isSkipDay(player);

        //跨天
        if (skipDay) {
            const buff = player.trialTower.buff;
            buff.freeRefreshUse = 0;
            buff.adRefreshUse = 0;
            return true;
        }

        return false;
    }


    /**
     * 重新随机buff
     * @param player 
     * @param fromPlayer 
     * @returns 0-成功，1-次数不足
     */
    public static refreshBuff(player: Player, fromPlayer: boolean): number {
        if (0 === player.trialTower.stageId) {
            return 0;
        }

        const buff = player.trialTower.buff;
        if (fromPlayer) {
            if (this.update(player)) {
                return this.refreshBuff(player, false);
            }
            if (buff.freeRefreshUse < this.getBuffRefreshFreeMax(player)) {
                buff.freeRefreshUse++;
            }
            else if (buff.adRefreshUse < this.getBuffRefreshADMax(player)) {
                buff.adRefreshUse++;
            }
            else {
                return 1;
            }
        }

        const config = CDStage.getData(player.trialTower.stageId);
        if (!config) {
            return E_MsgCode.StageConfigNotFind;
        }

        buff.refreshTime = ITimer.getServerTime();
        buff.selfBuff = config.selfSkills.length > 0 ? config.selfSkills[MathUtils.random(0, config.selfSkills.length - 1)] : 0;
        buff.enemyBuff = config.monsterSkills.length > 0 ? config.monsterSkills[MathUtils.random(0, config.monsterSkills.length - 1)] : 0;

        return 0;
    }


    /**
     * 更新排行榜
     * @param app 
     * @param session 
     * @param player 
     * @returns 
     */
    public static async updateRankSet(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {

        const idx = this.getStageIndex(player.trialTower.stageId);
        const time = player.trialTower.reachTime - SDServer.getServerCreateTime(player);

        const split = this.SCORE_SPLIT;
        const timeEnd = (time % split) || 1;
        const score = idx * split + split - timeEnd;
        const serverId = player.server.serverId;

        const infos = await app.rpc.data.RedisUtils.zrevrange(session, serverId, this.RankName, this.RankCount, this.RankCount, true);
        let minScore = 0;
        if (infos && infos.length === 2 && infos[1].length > 0) {
            minScore = Number(infos[1]);
            if (minScore >= score) {
                return;
            }
        }

        //添加
        await app.rpc.data.RedisUtils.zadd(session, serverId, this.RankName, score, player.playerId + "");

        //个数超出处理
        if (minScore > 0) {
            await app.rpc.data.RedisUtils.zremrangebyscore(session, serverId, this.RankName, 0, minScore);
        }
    }


    /**
     * 
     * @param score 
     * @returns 
     */
    public static getStageIndexByScore(score: number): number {
        const split = this.SCORE_SPLIT;
        return Math.floor(score / split);
    }








    /**
     * 获取战报
     * @param player 
     * @param reportType 
     * @returns 
     */
    public static battleReport(
        player: Player,
        reportType: E_BattleReportType
    ): any {

        const report = SDBattle.commonStage(player, reportType, player.trialTower.stageId, player.trialTower.killed);
        if (!(report instanceof BattleReport)) {
            return report;
        }

        //添加出场buff
        {
            const buff = player.trialTower.buff;
            if (buff.selfBuff !== 0) {
                const camp = report.getCamp(E_Camp.Left);
                camp.addBuff(buff.selfBuff);
            }
            if (buff.enemyBuff !== 0) {
                const camp = report.getCamp(E_Camp.Right);
                camp.addBuff(buff.enemyBuff);
            }
        }

        return report;
    }


    /**
     * 战斗校验
     * @param app 
     * @param session
     * @param player 
     * @param battleAttrs 
     * @param report 
     * @returns 
     */
    public static async battleVerify(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player,
        battleAttrs: number[],
        report: BattleReport
    ) {
        //任务
        SDMission.addSaveEventCount(player, E_MissionEventType.INS_TOWER, 1);

        const info = report.info;
        const stageId = info.stageId;
        const isBoss = info.isBoss;
        const stageConfig = CDStage.getData(stageId);
        const needKillMonsterNum = SDBattle.getStageMonsterNum(player, stageConfig);

        //战斗失败
        const win = battleAttrs[E_BattleAttr.WinCamp] === E_Camp.Left;
        if (!win) {
            const num = player.trialTower.killed;
            const delNum = CDStageGlobal.getData(E_StageGlobal.FaildDelMonsterKillNum).value;
            const have = MathUtils.clamp(num - delNum, 0, needKillMonsterNum);
            player.trialTower.killed = have;

            //返回
            return {
                c: 0
            };
        }

        const reportType = battleAttrs[E_BattleAttr.REPORT_TYPE];

        //掉落奖励
        let dropInfo: string = '';
        {
            const dropId = isBoss ? stageConfig.bossReward : stageConfig.monsterReward;
            dropInfo = SDDrop.givePlayerDefaultDrop(player, dropId);
        }

        //状态变化
        if (isBoss) {
            const nextConfig = CEStage.getNextStage(stageId);
            const ok = SDBattle.canEnterNextStage(player, reportType, nextConfig);

            player.trialTower.killed = 0;

            if (ok) {
                player.trialTower.stageId = nextConfig.id;
                player.trialTower.reachTime = ITimer.getServerTime();
            }

            this.refreshBuff(player, false);
            await this.updateRankSet(app, session, player);
        }
        else {
            const num = MathUtils.clamp(player.trialTower.killed + 1, 0, needKillMonsterNum);
            player.trialTower.killed = num;
        }

        return dropInfo;
    }
}