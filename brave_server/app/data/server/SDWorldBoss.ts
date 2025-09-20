import { Application, FrontendOrBackendSession } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { ExceptionUtils } from "../../utils/ExceptionUtils";
import { E_BattleReportError } from "../defs/battle/E_BattleReportError";
import { E_BattleReportType } from "../defs/battle/E_BattleReportType";
import { E_BattleVerifyError } from "../defs/battle/E_BattleVerifyError";
import { E_ChatChannel } from "../defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../defs/chat/E_ChatParamNum";
import { E_ChatSenderType } from "../defs/chat/E_ChatSenderType";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_DropFromType } from "../defs/item/E_DropFromType";
import { E_MailConfig } from "../defs/mail/E_MailConfig";
import { E_MailFromType } from "../defs/mail/E_MailFromType";
import { E_MailRewardStatus } from "../defs/mail/E_MailRewardStatus";
import { E_MailType } from "../defs/mail/E_MailType";
import { E_MissionEventType } from "../defs/mission/E_MissionEventType";
import { E_PlayerIncID } from "../defs/player/E_PlayerIncID";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { E_BattleAttr } from "../defs/server_fight/E_BattleAttr";
import { E_Camp } from "../defs/server_fight/E_Camp";
import { E_StageGlobal } from "../defs/stage/E_StageGlobal";
import { E_SystemNotifyType } from "../defs/systems/E_SystemNotifyType";
import { CDMail } from "../excel/CDMail";
import { CDStage } from "../excel/CDStage";
import { CDStageGlobal } from "../excel/CDStageGlobal";
import { CEDrop } from "../excel_extend/CEDrop";
import { CERankBossReward } from "../excel_extend/CERankBossReward";
import { CEStage } from "../excel_extend/CEStage";
import { BattleReport } from "../struct/BattleReport";
import { Mail } from "../struct/Mail";
import { Player } from "../struct/Player";
import { SystemPlayer } from "../struct/SystemPlayer";
import { SysWorldBossRewardInfo } from "../struct/SysWorldBossRewardInfo";
import { WorldBossRankReward } from "../struct/WorldBossRankReward";
import { SDBattle } from "./SDBattle";
import { SDChat } from "./SDChat";
import { SDDrop } from "./SDDrop";
import { SDMission } from "./SDMission";
import { SDPlayer } from "./SDPlayer";
import { SDServer } from "./SDServer";


/**
 * 数据-世界boss
 */
export abstract class SDWorldBoss {



    /**
     * 获取boss的战斗场景id
     * @param player 
     * @param time 
     * @returns 
     */
    public static getStageConfigId(player: Player, time = ITimer.getServerTime()): number {
        const count = 7;
        const ct = SDServer.getServerCreateTime(player);
        const st = TimerUtils.getDayZeroTime(ct);
        const zt = TimerUtils.getDayZeroTime(time);
        const day = Math.floor((zt - st) / E_TimeConfig.Day);
        const idx = MathUtils.clamp(day % count, 0, count - 1);
        const stageId = CEStage.worldBossStage.getKeys()[idx];
        return stageId;
    }


    /**
     * 是否需要创建邮件
     * @param player 
     * @returns 
     */
    public static isNeedReqCreateMail(player: Player): boolean {
        const vs = player.worldBoss.getRankRewardValues();
        return vs.length > 0;
    }

    /**
     * 挑战结束时间
     * @param nowTime 
     * @returns 
     */
    public static getChallengeEndTime(nowTime = ITimer.getServerTime()): number {
        const zt = TimerUtils.getDayZeroTime(nowTime);
        const h = CDStageGlobal.getData(E_StageGlobal.WorldBossChallengeEndTime).value;
        const countPoint = E_TimeConfig.Hour * h;
        return zt + countPoint;
    }


    //client-export-end (客户端以下代码不导出)


    /**排行榜长度 */
    public static readonly RANK_COUNT = 100;
    /**排行榜名字 */
    public static readonly RANK_NAME = 'WorldBossRank';


    /**
     * 系统更新
     * @param app 
     * @param session 
     * @param sysPlayer 
     * @param nowTime 
     */
    public static async sysUpdate(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number) {

        await this.checkNewRankReward(app, session, sysPlayer, nowTime);
        await this.chekClearRank(app, session, sysPlayer, nowTime);
        await this.giveRankReward(app, session, sysPlayer, nowTime);
    }


    /**
     * 新排行榜奖励
     * @param app 
     * @param session 
     * @param sysPlayer 
     * @param nowTime 
     * @returns 
     */
    private static async checkNewRankReward(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number) {

        const wb = sysPlayer.worldBoss;

        //检测新排行榜
        const zt = TimerUtils.getDayZeroTime(nowTime);
        const lt = TimerUtils.getDayZeroTime(wb.rewardGiveTime);
        if (zt === lt) {
            return;     //没有跨天
        }

        const countTime = this.getChallengeEndTime(nowTime);
        if (nowTime < countTime) {
            return;     //还没到点
        }

        //执行
        {
            const infos = await app.rpc.data.RedisUtils.zrevrange(session, sysPlayer.serverId, this.RANK_NAME, 0, -1, true);

            const newRank = SysWorldBossRewardInfo.create();
            newRank.time = countTime;
            wb.putHistory(countTime, newRank);

            const rankList = newRank.getRankList();
            const undoIndexList = newRank.getUndoIndexList();

            if (infos.length >= 2) {
                for (let i = 0, len = infos.length; i < len; i += 2) {
                    rankList[i] = Number(infos[i]);                 //playerId
                    rankList[i + 1] = Number(infos[i + 1]);         //score
                    undoIndexList.push(i);
                }
            }

            //广播信息
            if (infos.length >= 2) {
                const chatMsg = await SDChat.getDefChatMessage(app, session, nowTime, E_ChatChannel.System, E_ChatSenderType.WorldBossRank, null, sysPlayer);
                chatMsg.putParamNum(E_ChatParamNum.PlayerId, Number(infos[0]));
                chatMsg.putParamNum(E_ChatParamNum.ContentId, 2119);
                chatMsg.putParamNum(E_ChatParamNum.WordBossRank, 1);
                await SDChat.sendComplete(app, session, chatMsg);
            }
        }

        //排行榜最多保存 x 个
        {
            const saveCapacity = E_MailConfig.TimeoutMaxDay;
            const ks = wb.getHistoryKeys();
            while (ks.length > saveCapacity) {
                wb.removeHistory(ks[0]);
            }
        }

        //更新统计时间
        wb.rewardGiveTime = nowTime;
        sysPlayer.updateCount++;
    }


    /**
     * 清空排行榜
     * @param app 
     * @param session
     * @param sysPlayer 
     * @param nowTime
     */
    private static async chekClearRank(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number
    ) {

        const wb = sysPlayer.worldBoss;
        const zt = TimerUtils.getDayZeroTime(nowTime);
        const lt = TimerUtils.getDayZeroTime(wb.clearRankTime);

        if (zt === lt) {
            return;     //没有跨天
        }

        //执行
        {
            await app.rpc.data.RedisUtils.zremrangebyscore(session, sysPlayer.serverId, this.RANK_NAME, 0, Number.MAX_SAFE_INTEGER);
        }

        wb.clearRankTime = nowTime;
        sysPlayer.updateCount++;
    }


    /**
     * 确认排名给奖励
     * @param app 
     * @param sysPlayer 
     * @param nowTime
     */
    private static async giveRankReward(
        app: Application,
        session: FrontendOrBackendSession,
        sysPlayer: SystemPlayer,
        nowTime: number
    ) {

        const createStartTime = nowTime - E_MailConfig.TimeoutMaxDay * E_TimeConfig.Day;
        const wb = sysPlayer.worldBoss;
        const hisList = wb.getHistoryValues();
        const MAX_CREATE = 50;        //一次发放限定个数
        let createCount = 0;

        for (let hisIdx = hisList.length - 1; hisIdx >= 0; hisIdx--) {
            const history = hisList[hisIdx];
            const undoIndexList = history.getUndoIndexList();
            if (0 === undoIndexList.length) {
                continue;
            }

            const time = history.time;
            if (time <= createStartTime) {
                continue;       //计算发放，邮件也过期了
            }

            const infos = history.getRankList();

            for (let i = undoIndexList.length - 1; i >= 0; i--) {

                const idx = undoIndexList.pop();
                const playerId = infos[idx];
                const score = infos[idx + 1];

                let online = false;
                let wbrr: WorldBossRankReward = null;

                //更改玩家数据
                const msg = await SDPlayer.lockSelfProcess(app, session, (player: Player) => {

                    online = player.playerInfo.online;

                    const exist = player.worldBoss.getRankReward(time);
                    if (exist) {
                        return ExceptionUtils.addMsgErrorInfo({
                            c: 1
                        });
                    }
                    else {
                        wbrr = WorldBossRankReward.create();
                        wbrr.time = time;
                        wbrr.rankIndex = Math.floor(idx / 2);
                        wbrr.rankScore = score;

                        const wb = player.worldBoss;
                        wb.putRankReward(time, wbrr.clone());
                        //保存记录
                        if (!wb.rankJoined || wbrr.rankIndex < wb.maxRankIndex) {
                            wb.rankJoined = true;
                            wb.maxRankIndex = wbrr.rankIndex;
                        }
                        return {
                            c: 0
                        };
                    }
                }, playerId);

                //保存成功
                if (msg && typeof (msg) === 'object' && msg.c === 0) {
                    if (online) {
                        SDPlayer.notify(app, session, sysPlayer.serverId, playerId, E_SystemNotifyType.WorldBossRankReward, wbrr.stringify(true));
                    }
                }
                else {
                    if (!msg || typeof (msg) !== 'object' || msg.c !== 1) {
                        undoIndexList.unshift(idx);     //不成功，把id加回去
                    }
                }

                if (wbrr) {
                    wbrr.destroy();
                }

                sysPlayer.updateCount++;

                if (++createCount >= MAX_CREATE) {
                    return;
                }
            }
        }
    }


    /**
     * 初始化
     * @param app 
     * @param player 
     */
    public static async createInit(app: Application, player: Player) {
        // player.worldBoss.timeStamp = TimeUtils.getDayZeroTime(player.createTime);
        await this.updateTimeStamp(app, player, player.playerInfo.loginTime);
    }


    /**
    * 登陆
    * @param app 
    * @param player 
    */
    public static async processLogin(app: Application, player: Player) {
        await this.updateTimeStamp(app, player, player.playerInfo.loginTime);
        this.createMail(player);
    }


    /**
     * 更新时间戳
     * @param app 
     * @param player 
     */
    public static async updateTimeStamp(
        app: Application,
        player: Player,
        nowTime = ITimer.getServerTime()
    ) {
        const zt = TimerUtils.getDayZeroTime(nowTime);
        const wb = player.worldBoss;
        if (wb.timeStamp !== zt) {
            wb.timeStamp = zt;
            wb.maxScore = 0;
            wb.fightTimes = 0;
        }
    }


    /**
     * 更新排行榜
     * @param app 
     * @param session 
     * @param player 
     */
    public static async updateRankSet(
        app: Application,
        session: FrontendOrBackendSession,
        player: Player
    ) {
        await app.rpc.data.RedisUtils.zadd(session, player.server.serverId, this.RANK_NAME, player.worldBoss.maxScore, player.playerId + '');
    }


    /**
     * 创建邮件
     * @param player 
     */
    public static createMail(player: Player): void {

        const rewardTimes = player.worldBoss.getRankRewardKeys();
        const rewardList = player.worldBoss.getRankRewardValues();

        for (let i = rewardList.length - 1; i >= 0; i--) {
            const r = rewardList[i];
            const rankConfig = CERankBossReward.getRankIndexReward(r.rankIndex);
            const configId = rankConfig.mailid;
            const config = CDMail.getData(configId);
            let drop: SDDrop = null;

            //掉落物品
            if (config && config.drop > 0) {
                const dropList = CEDrop.getDropConfigListByGroupId(player, config.drop, 1);
                drop = SDDrop.create();
                SDDrop.processDrop(player, dropList, drop);
            }

            //创建邮件
            const mail = Mail.create();
            {
                mail.mailId = SDPlayer.getUniqueIndex(player, E_PlayerIncID.Mail);
                player.mailBox.putMail(mail.mailId, mail);

                mail.mailType = E_MailType.WorldBossRank;
                mail.readed = false;
                mail.rewardStatus = E_MailRewardStatus.None;
                mail.createTime = rewardTimes[i];
                mail.validTime = mail.createTime + E_TimeConfig.Day * E_MailConfig.TimeoutMaxDay;
                mail.mailFromType = E_MailFromType.Excel;
                mail.configId = configId;
                mail.param = r.rankIndex + ', ' + r.rankScore;
            }

            //给奖励
            if (drop && drop.getDropCount() > 0) {
                mail.rewardStatus = E_MailRewardStatus.Doing;
                drop.processBuffAdded(player, E_DropFromType.WorldBossRank);
                drop.copyToDropContent(player, mail.drop);
            }

            //释放资源
            if (drop) {
                drop.destroy();
                drop = null;
            }
        }

        //创建完清空数据
        player.worldBoss.clearRankRewardMap();
    }


    /**
     * 获取战报
     * @param player 
     * @param reportType 
     * @returns 
     */
    public static async battleReport(
        app: Application,
        player: Player,
        reportType: E_BattleReportType,
        nowTime: number
    ) {

        await this.updateTimeStamp(app, player, nowTime);

        const startTime = TimerUtils.getDayZeroTime(nowTime);
        const endTime = this.getChallengeEndTime(nowTime);

        if (nowTime > endTime) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_BattleReportError.WorldBossTimeEnd,        //错过挑战时间
                reportType: reportType,
            });
        }

        const stageId = this.getStageConfigId(player, startTime);
        const stageConfig: CDStage = CDStage.getData(stageId);
        if (!stageConfig) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.StageConfigNotFind,    //没有关卡配置
                reportType: reportType,
                i: stageId
            });
        }

        const report = SDBattle.commonMonster(player, reportType, stageId, 0, stageConfig.boss, true);

        return report;
    }


    /**
     *  战斗校验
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

        await this.updateTimeStamp(app, player);

        //战斗失败
        const win = battleAttrs[E_BattleAttr.WinCamp] === E_Camp.Left;
        if (!win) {
            SDMission.addSaveEventCount(player, E_MissionEventType.INS_BOSS, 1);
            return {
                c: 0        //不会出现，必赢
            };
        }

        //掉落奖励
        const info = report.info;
        let dropInfo: string = '';

        //状态变化
        {
            const nowTime = ITimer.getServerTime();
            const startTime = info.startTime || 0;
            const endTime = this.getChallengeEndTime(startTime);

            if (nowTime >= endTime) {
                return {
                    c: E_BattleVerifyError.WorldBossRankResetTimeEnd
                };
            }

            //纪录数据
            const wb = player.worldBoss;
            wb.fightTimes++;
            const score = battleAttrs[E_BattleAttr.MonsterHurtCount];
            if (score > wb.maxScore || 1 === wb.fightTimes) {
                wb.maxScore = score;
                await this.updateRankSet(app, session, player);
            }

            //首次奖励
            if (1 === wb.fightTimes) {
                const stageId = info.stageId;
                const stageConfig = CDStage.getData(stageId);
                const dropId = stageConfig.bossReward;
                dropInfo = SDDrop.givePlayerDefaultDrop(player, dropId);
            }
        }

        SDMission.addSaveEventCount(player, E_MissionEventType.INS_BOSS, 1);

        return dropInfo;
    }

}